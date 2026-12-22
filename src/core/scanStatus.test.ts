import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockStorage: Record<string, unknown> = {}

vi.stubGlobal('chrome', {
  storage: {
    local: {
      get: vi.fn(async (key: string) => ({ [key]: mockStorage[key] })),
      set: vi.fn(async (obj: Record<string, unknown>) => {
        Object.assign(mockStorage, obj)
      }),
    },
  },
})

beforeEach(() => {
  Object.keys(mockStorage).forEach((k) => delete mockStorage[k])
  vi.clearAllMocks()
})

import {
  rearmDeadlineNotificationsForId,
  getNotifiedDeadlineKeys,
  saveNotifiedDeadlineKeys,
  addNotifiedDeadlineKeys,
} from './scanStatus'

describe('rearmDeadlineNotificationsForId', () => {
  it('指定idに紐づく通知済みキーだけを取り除く', async () => {
    await saveNotifiedDeadlineKeys(['a:1h', 'a:24h', 'b:24h'])
    await rearmDeadlineNotificationsForId('a')
    expect(await getNotifiedDeadlineKeys()).toEqual(['b:24h'])
  })

  it('区切り文字込みの前方一致のため、部分一致するidを誤って削除しない（m1 と m10）', async () => {
    await saveNotifiedDeadlineKeys(['m1:24h', 'm10:24h'])
    await rearmDeadlineNotificationsForId('m1')
    expect(await getNotifiedDeadlineKeys()).toEqual(['m10:24h'])
  })

  it('該当キーが無ければストレージへの書き込みをしない', async () => {
    await saveNotifiedDeadlineKeys(['b:24h'])
    vi.clearAllMocks()
    await rearmDeadlineNotificationsForId('a')
    expect(chrome.storage.local.set).not.toHaveBeenCalled()
    expect(await getNotifiedDeadlineKeys()).toEqual(['b:24h'])
  })

  it('通知済みキーが未設定でも例外を投げない', async () => {
    await expect(rearmDeadlineNotificationsForId('a')).resolves.toBeUndefined()
  })
})

describe('addNotifiedDeadlineKeys', () => {
  it('書き込む直前の保存値に新しいキーを足す（別の画面が先に書いたキーを落とさない）', async () => {
    // ポップアップが古い一覧を読んだ後に、Service Worker が別のキーを書いた状況
    const staleSnapshot = await getNotifiedDeadlineKeys()
    await saveNotifiedDeadlineKeys(['sw:24h'])
    await addNotifiedDeadlineKeys(['popup:24h'])
    expect(staleSnapshot).toEqual([])
    expect(new Set(await getNotifiedDeadlineKeys())).toEqual(new Set(['sw:24h', 'popup:24h']))
  })

  it('同時に2か所から足しても両方のキーが残る', async () => {
    await saveNotifiedDeadlineKeys(['old:24h'])
    await Promise.all([addNotifiedDeadlineKeys(['a:24h']), addNotifiedDeadlineKeys(['b:3h'])])
    expect(new Set(await getNotifiedDeadlineKeys())).toEqual(new Set(['old:24h', 'a:24h', 'b:3h']))
  })

  it('既にあるキーは重複させない', async () => {
    await saveNotifiedDeadlineKeys(['a:24h'])
    await addNotifiedDeadlineKeys(['a:24h', 'b:24h'])
    expect(await getNotifiedDeadlineKeys()).toEqual(['a:24h', 'b:24h'])
  })

  it('別の処理が剥がしたキーを、足す側の古い一覧から復活させない', async () => {
    await saveNotifiedDeadlineKeys(['a:24h', 'b:24h'])
    await rearmDeadlineNotificationsForId('a')
    await addNotifiedDeadlineKeys(['c:24h'])
    expect(await getNotifiedDeadlineKeys()).toEqual(['b:24h', 'c:24h'])
  })

  it('剥がす処理と同時に足しても、剥がしたキーを復活させず足したキーも落とさない', async () => {
    // 実際の chrome.storage と同じく get/set の完了がイベントループをまたぐようにする
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
    const local = chrome.storage.local as unknown as { get: unknown; set: unknown }
    const original = { get: local.get, set: local.set }
    local.get = vi.fn(async (key: string) => {
      await tick()
      return { [key]: structuredClone(mockStorage[key]) }
    })
    local.set = vi.fn(async (obj: Record<string, unknown>) => {
      await tick()
      Object.assign(mockStorage, obj)
    })
    try {
      mockStorage.notifiedDeadlineKeys = ['a:24h', 'b:24h']
      await Promise.all([addNotifiedDeadlineKeys(['c:24h']), rearmDeadlineNotificationsForId('a')])
      expect(mockStorage.notifiedDeadlineKeys).toEqual(['b:24h', 'c:24h'])
    } finally {
      local.get = original.get
      local.set = original.set
    }
  })
})
