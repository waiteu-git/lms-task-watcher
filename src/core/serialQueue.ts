// 読み→書き換え→書きで保存値を更新する処理を、同じ画面（コンテキスト）の中で1本の列に並べる。
// 同時に走ると後の書き込みが前の分を消すため、渡した処理を前の処理が終わってから順に行う。
// 前の処理が失敗しても列は止めない（失敗はその処理の呼び出し元にだけ返す）。
export function createSerialQueue(): <T>(task: () => Promise<T>) => Promise<T> {
  let tail: Promise<unknown> = Promise.resolve()
  return <T>(task: () => Promise<T>): Promise<T> => {
    const run = tail.then(task)
    tail = run.catch(() => undefined)
    return run
  }
}
