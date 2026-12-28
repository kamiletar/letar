import { WATCH_POLICY } from '@letar/folder-scan/season'
import { folderAction, type FolderPort } from './folder'
import { openHistory } from './history'

type Recent = { tree: string; name: string }
interface LibraryPort extends FolderPort {
  openRecent(tree: string): Promise<string>
  clearHistory(): Promise<null>
  history(limit: number, age: number): Promise<{ tree: string | null; token: number; raw: string; recent: Recent[] }>
  saveHistory(token: number, sequence: number, raw: string): Promise<boolean>
}
export type LibraryAction = keyof FolderPort | 'clear' | 'recent'

export async function library(port: LibraryPort, action: LibraryAction, previous: string | null, tree?: string) {
  const folder = action === 'clear'
    ? await folderAction({ ...port, forget: () => port.clearHistory() }, 'forget', previous)
    : action === 'recent'
    ? await folderAction({ ...port, choose: () => port.openRecent(tree ?? '') }, 'choose', previous)
    : await folderAction(port, action, previous)
  try {
    const snapshot = await port.history(WATCH_POLICY.folderLimit, WATCH_POLICY.folderAge)
    let sequence = 0
    const history = snapshot.tree ? openHistory(snapshot.tree, snapshot.raw) : null
    return {
      folder,
      recent: snapshot.recent,
      history,
      persist: () =>
        history ? port.saveHistory(snapshot.token, ++sequence, history.serialize()) : Promise.resolve(false),
    }
  } catch {
    return {
      folder: { ...folder, error: 'Не удалось загрузить историю просмотра.' },
      recent: [],
      history: null,
      persist: async () => false,
    }
  }
}
