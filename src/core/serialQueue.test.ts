import { describe, it, expect } from 'vitest'
import { createSerialQueue } from './serialQueue'

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('createSerialQueue', () => {
  it('渡した処理を前の処理が終わってから順に行う', async () => {
    const enqueue = createSerialQueue()
    const log: string[] = []
    const task = (name: string) => async () => {
      log.push(`${name}:start`)
      await tick()
      log.push(`${name}:end`)
      return name
    }
    const results = await Promise.all([enqueue(task('a')), enqueue(task('b'))])
    expect(results).toEqual(['a', 'b'])
    expect(log).toEqual(['a:start', 'a:end', 'b:start', 'b:end'])
  })

  it('前の処理が失敗しても次の処理は行い、失敗はその呼び出し元にだけ返す', async () => {
    const enqueue = createSerialQueue()
    const failed = enqueue(async () => {
      throw new Error('boom')
    })
    const next = enqueue(async () => 'ok')
    await expect(failed).rejects.toThrow('boom')
    await expect(next).resolves.toBe('ok')
  })
})
