/** Общая политика локального просмотра на компьютере и телефоне. */
export const WATCH_POLICY = {
  saveInterval: 5000,
  positionAge: 30 * 86400000,
  folderAge: 90 * 86400000,
  folderLimit: 10,
  minimumPercent: 2,
  completedPercent: 95,
} as const
export function resumeSeconds(time: number, duration: number) {
  return duration > 0 && time > 0 && time / duration * 100 <= WATCH_POLICY.completedPercent ? time : 0
}
