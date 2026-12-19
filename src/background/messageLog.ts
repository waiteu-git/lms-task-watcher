// runtime メッセージをログに出す時の要約。
// メッセージ本体には履修中の講義名や LETUS のURLが入りうるため、
// type と（配列があれば）件数だけを残し、中身は出さない。
export type MessageLogSummary = { type: string | undefined; count?: number }

export function summarizeMessageForLog(message: unknown): MessageLogSummary {
  if (typeof message !== 'object' || message === null) return { type: undefined }
  const record = message as Record<string, unknown>
  const type = typeof record.type === 'string' ? record.type : undefined
  const arrayPayload = Object.values(record).find((v) => Array.isArray(v)) as unknown[] | undefined
  return arrayPayload ? { type, count: arrayPayload.length } : { type }
}
