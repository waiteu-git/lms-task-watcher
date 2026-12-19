import { describe, it, expect } from 'vitest'
import { summarizeMessageForLog } from './messageLog'

describe('summarizeMessageForLog', () => {
  it('メッセージの type だけを残し、コース名やURLなどの中身を含めない', () => {
    const summary = summarizeMessageForLog({
      type: 'UPSERT_COURSES',
      courses: [
        { id: '1', name: '講義A', url: 'https://example.invalid/course/view.php?id=1' },
        { id: '2', name: '講義B', url: 'https://example.invalid/course/view.php?id=2' },
      ],
    })
    expect(summary).toEqual({ type: 'UPSERT_COURSES', count: 2 })
    expect(JSON.stringify(summary)).not.toContain('講義A')
    expect(JSON.stringify(summary)).not.toContain('example.invalid')
  })

  it('配列の中身が無いメッセージは type だけを返す', () => {
    expect(summarizeMessageForLog({ type: 'OPEN_DASHBOARD' })).toEqual({ type: 'OPEN_DASHBOARD' })
  })

  it('type が文字列でない・メッセージがオブジェクトでない場合も中身を出さない', () => {
    expect(summarizeMessageForLog('secret')).toEqual({ type: undefined })
    expect(summarizeMessageForLog(null)).toEqual({ type: undefined })
    expect(summarizeMessageForLog({ type: { nested: 'x' } })).toEqual({ type: undefined })
  })
})
