import { seasonFontGroup, splitCollections } from '@letar/folder-scan/season'
import { indexSeason, type MediaDocument } from './season'
import { subtitleOptions } from './subtitles'
import { manualVoices } from './watch'

export interface Page {
  files: MediaDocument[]
  done: boolean
  skipped: number
}
interface ScanPort {
  setSeasonFonts?(token: number, groups: ReturnType<typeof seasonFontGroup>): Promise<void>
  nextPage(token: number, first: boolean): Promise<Page>
  cancelScan(token: number): void
}
function collectionsFor(groups: ReturnType<typeof splitCollections>) {
  return groups.map(({ path, files: group }) => {
    const index = indexSeason(group)
    return {
      path,
      index: { ...index, subtitles: subtitleOptions(group, index.tracks), manual: manualVoices(group, index.issues) },
    }
  })
}
export type ScanState =
  | { status: 'reading'; count: number }
  | {
    status: 'ready'
    collections: ReturnType<typeof collectionsFor>
    index: ReturnType<typeof collectionsFor>[number]['index']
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
          const groups = splitCollections(files)
          await port.setSeasonFonts?.(token, groups.flatMap((group) => seasonFontGroup(group.files)))
          if (current !== token) { return }
          const collections = collectionsFor(groups)
          update({
            status: 'ready',
            collections,
            index: collections[0].index,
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
