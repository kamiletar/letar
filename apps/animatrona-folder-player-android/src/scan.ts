import { indexSeason, type MediaDocument } from './season'
import { manualVoices } from './watch'

export interface Page {
  files: MediaDocument[]
  done: boolean
  skipped: number
}
interface ScanPort {
  nextPage(token: number, first: boolean): Promise<Page>
  cancelScan(token: number): void
}
export type ScanState =
  | { status: 'reading'; count: number }
  | {
    status: 'ready'
    index: ReturnType<typeof indexSeason> & { manual: ReturnType<typeof manualVoices> }
    skipped: number
  }
  | { status: 'cancelled' | 'error' }

let sequence = 0
export function createScanner(port: ScanPort, update: (value: ScanState) => void) {
  let current: number | undefined
  function dispose() {
    if (current !== undefined) { port.cancelScan(current) }
    current = undefined
  }
  async function start() {
    dispose()
    const token = ++sequence
    current = token
    const files: MediaDocument[] = []
    update({ status: 'reading', count: 0 })
    try {
      let first = true
      while (current === token) {
        const page = await port.nextPage(token, first)
        if (current !== token) { return }
        first = false
        files.push(...page.files)
        if (page.done) {
          const index = indexSeason(files)
          update({
            status: 'ready',
            index: { ...index, manual: manualVoices(files, index.issues) },
            skipped: page.skipped,
          })
          return
        }
        update({ status: 'reading', count: files.length })
      }
    } catch {
      if (current === token) { update({ status: 'error' }) }
    } finally {
      if (current === token) { dispose() }
    }
  }
  return {
    start,
    dispose,
    cancel() {
      dispose()
      update({ status: 'cancelled' })
    },
  }
}
