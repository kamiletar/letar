export const UNLOCK_MS = 2000

/** Время берём с клавиши Android, чтобы очередь JS не склеивала разнесённые нажатия. */
export function createUnlockSequence() {
  let first: number | undefined
  let minus = false
  return (up: boolean, at: number) => {
    const timely = first !== undefined && at >= first && at - first <= UNLOCK_MS
    if (timely && !minus && !up) {
      minus = true
      return false
    }
    const unlock = timely && minus && up
    first = up && !unlock ? at : undefined
    minus = false
    return unlock
  }
}
