export type Replica<S, O> = { snapshot: S; pending: O[]; seen: number }
/** Обмен по одному документу. Сервер обязан распознавать повтор по стабильному ID.
 * commit записывает только поверх версии, полученной от read. При гонке повторяем позже.
 */
export async function synchronize<S, O>(
  read: () => Promise<Replica<S, O>>,
  commit: (next: Replica<S, O>, previous: Replica<S, O>) => Promise<void>,
  exchange: (op: O | undefined, snapshot: S) => Promise<{ snapshot: S } | { error: string }>,
) {
  for (;;) {
    const old = await read()
    const result = await exchange(old.pending[0], old.snapshot)
    if ('error' in result) { return result.error }
    const pending = old.pending.slice(1)
    await commit({ snapshot: result.snapshot, pending, seen: Date.now() }, old)
    if (!pending.length) { return }
  }
}
