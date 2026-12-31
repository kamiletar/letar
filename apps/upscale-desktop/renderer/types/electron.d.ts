export type Item = { name: string; status: string; progress: number; output?: string; error?: boolean }
export type State = { items: Item[]; busy: boolean; message: string }
export interface ElectronAPI {
  select: (folder: boolean) => Promise<void>
  drop: (files: File[]) => Promise<void>
  start: () => Promise<void>
  stop: () => void
  clear: () => void
  open: (index: number) => void
  listen: (listener: (state: State) => void) => () => void
}
declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
