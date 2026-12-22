import {
  ASSIGNMENT_SCAN_STATUS_KEY,
  DEADLINE_SCAN_STATUS_KEY,
  IGNORED_ASSIGNMENT_IDS_KEY,
  LAST_REFRESH_AT_KEY,
  LAST_STALE_NOTIFICATION_AT_KEY,
  NOTIFIED_DEADLINE_KEYS_KEY,
} from '../constants'
import { createSerialQueue } from './serialQueue'

export type ScanState = 'idle' | 'running' | 'completed' | 'error'

export type AssignmentScanStatus = {
  state: ScanState
  startedAt: string | null
  finishedAt: string | null
  totalCourses: number
  completedCourses: number
  currentCourseName: string
  detectedCount: number
  errorMessage: string | null
}

export type DeadlineScanStatus = {
  state: ScanState
  startedAt: string | null
  finishedAt: string | null
  totalItems: number
  completedItems: number
  currentItemTitle: string
  detectedCount: number
  errorMessage: string | null
}

export const initialAssignmentScanStatus: AssignmentScanStatus = {
  state: 'idle',
  startedAt: null,
  finishedAt: null,
  totalCourses: 0,
  completedCourses: 0,
  currentCourseName: '',
  detectedCount: 0,
  errorMessage: null,
}

export const initialDeadlineScanStatus: DeadlineScanStatus = {
  state: 'idle',
  startedAt: null,
  finishedAt: null,
  totalItems: 0,
  completedItems: 0,
  currentItemTitle: '',
  detectedCount: 0,
  errorMessage: null,
}

export async function getAssignmentScanStatus(): Promise<AssignmentScanStatus> {
  const result = (await chrome.storage.local.get(
    ASSIGNMENT_SCAN_STATUS_KEY,
  )) as {
    assignmentScanStatus?: AssignmentScanStatus
  }

  return result.assignmentScanStatus ?? initialAssignmentScanStatus
}

export async function getDeadlineScanStatus(): Promise<DeadlineScanStatus> {
  const result = (await chrome.storage.local.get(DEADLINE_SCAN_STATUS_KEY)) as {
    deadlineScanStatus?: DeadlineScanStatus
  }

  return result.deadlineScanStatus ?? initialDeadlineScanStatus
}

export async function getLastRefreshAt(): Promise<string | null> {
  const result = (await chrome.storage.local.get(LAST_REFRESH_AT_KEY)) as {
    lastSuccessfulRefreshAt?: string
  }

  return result.lastSuccessfulRefreshAt ?? null
}

export async function saveLastRefreshAt(value: string): Promise<void> {
  await chrome.storage.local.set({
    lastSuccessfulRefreshAt: value,
  })
}

export async function getLastStaleNotificationAt(): Promise<string | null> {
  const result = (await chrome.storage.local.get(
    LAST_STALE_NOTIFICATION_AT_KEY,
  )) as {
    lastStaleRefreshNotificationAt?: string
  }

  return result.lastStaleRefreshNotificationAt ?? null
}

export async function saveLastStaleNotificationAt(value: string): Promise<void> {
  await chrome.storage.local.set({
    lastStaleRefreshNotificationAt: value,
  })
}

export async function getIgnoredAssignmentIds(): Promise<string[]> {
  const result = (await chrome.storage.local.get(IGNORED_ASSIGNMENT_IDS_KEY)) as {
    ignoredAssignmentIds?: string[]
  }

  return result.ignoredAssignmentIds ?? []
}

export async function saveIgnoredAssignmentIds(ignoredAssignmentIds: string[]) {
  await chrome.storage.local.set({
    ignoredAssignmentIds,
  })
}

export async function getNotifiedDeadlineKeys(): Promise<string[]> {
  const result = (await chrome.storage.local.get(NOTIFIED_DEADLINE_KEYS_KEY)) as {
    notifiedDeadlineKeys?: string[]
  }

  return result.notifiedDeadlineKeys ?? []
}

export async function saveNotifiedDeadlineKeys(notifiedDeadlineKeys: string[]) {
  await chrome.storage.local.set({
    notifiedDeadlineKeys,
  })
}

// 通知済みキーを「足す」時の書き込み。ポップアップと Service Worker の両方が同じキーを
// 読み→足し→書きするため、古い一覧をそのまま書くと後に書いた側が相手のキーを消す。
// 書く直前に保存値を読み直し、今回足すキーとの和集合だけを書く（古い一覧は使わないので、
// 別の処理が剥がしたキーも復活させない）。同じ画面の中の呼び出しは、剥がす側
// （rearmDeadlineNotificationsForId）も含めて1本の列に並べる。
const enqueueNotifiedKeysWrite = createSerialQueue()

export function addNotifiedDeadlineKeys(added: Iterable<string>): Promise<void> {
  const toAdd = Array.from(added)
  return enqueueNotifiedKeysWrite(async () => {
    const current = await getNotifiedDeadlineKeys()
    const merged = new Set(current)
    const missing = toAdd.filter((key) => !merged.has(key))
    if (missing.length === 0) return
    for (const key of missing) merged.add(key)
    await saveNotifiedDeadlineKeys(Array.from(merged))
  })
}

// 締切を変更したら、その課題の通知済みキー（`${id}:${hours}h`）を剥がし、
// 新しい締切に対して締切通知を再アームする（延長時に再通知が抑制されないように）。
// `${id}:` への前方一致（区切り文字込み）なので m1 と m10 のような部分一致は起きない。
export function rearmDeadlineNotificationsForId(id: string): Promise<void> {
  return enqueueNotifiedKeysWrite(async () => {
    const keys = await getNotifiedDeadlineKeys()
    const next = keys.filter((k) => !k.startsWith(`${id}:`))
    if (next.length !== keys.length) await saveNotifiedDeadlineKeys(next)
  })
}

export async function waitForAssignmentScanToFinish(
  onTick: () => Promise<void>,
): Promise<void> {
  const startedAt = Date.now()

  while (Date.now() - startedAt < 180_000) {
    const status = await getAssignmentScanStatus()
    await onTick()

    if (status.state === 'completed') {
      return
    }

    if (status.state === 'error') {
      throw new Error(status.errorMessage ?? '課題候補検索でエラー')
    }

    await new Promise((resolve) => setTimeout(resolve, 800))
  }

  throw new Error('課題候補検索がタイムアウトしました')
}

export async function waitForDeadlineScanToFinish(
  onTick: () => Promise<void>,
): Promise<void> {
  const startedAt = Date.now()

  while (Date.now() - startedAt < 240_000) {
    const status = await getDeadlineScanStatus()
    await onTick()

    if (status.state === 'completed') {
      return
    }

    if (status.state === 'error') {
      throw new Error(status.errorMessage ?? '締切読み取りでエラー')
    }

    await new Promise((resolve) => setTimeout(resolve, 800))
  }

  throw new Error('締切読み取りがタイムアウトしました')
}
