import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NOTIFICATION_TARGETS_KEY } from '../background/storageKeys'

const store: Record<string, unknown> = {}
const notificationsCreate = vi.fn((_id: string, _opts: unknown, cb?: () => void) => cb?.())

// 実際の chrome.storage と同じく get/set の完了がイベントループをまたぐようにする
const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

vi.stubGlobal('chrome', {
  storage: {
    local: {
      get: vi.fn(async (key: string) => {
        await tick()
        return { [key]: store[key] }
      }),
      set: vi.fn(async (obj: Record<string, unknown>) => {
        await tick()
        Object.assign(store, obj)
      }),
    },
  },
  notifications: { create: notificationsCreate },
  runtime: { lastError: undefined },
})

const { createNotification } = await import('./notification')

beforeEach(() => {
  Object.keys(store).forEach((k) => delete store[k])
  notificationsCreate.mockClear()
})

describe('createNotification', () => {
  it('保存と通知の作成が終わるまで待てる Promise を返す', async () => {
    await createNotification('n1', 't', 'm', 'https://example.invalid/1')
    expect(store[NOTIFICATION_TARGETS_KEY]).toEqual({ n1: 'https://example.invalid/1' })
    expect(notificationsCreate).toHaveBeenCalledTimes(1)
  })

  it('同時に2件作っても、クリック先の対応表から片方が消えない', async () => {
    await Promise.all([
      createNotification('n1', 't', 'm', 'https://example.invalid/1'),
      createNotification('n2', 't', 'm', 'https://example.invalid/2'),
    ])
    expect(store[NOTIFICATION_TARGETS_KEY]).toEqual({
      n1: 'https://example.invalid/1',
      n2: 'https://example.invalid/2',
    })
    expect(notificationsCreate).toHaveBeenCalledTimes(2)
  })
})
