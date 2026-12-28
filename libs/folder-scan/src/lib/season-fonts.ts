import type { MediaDocument } from './episodes'
import { FONT_EXTENSIONS, hasExtension } from './media-extensions'

/** Проверяем относительный путь, не обращаясь к файловой системе. */
export function isSeasonFont(file: MediaDocument) {
  return hasExtension(file.relativePath, FONT_EXTENSIONS) && /(?:^|\/)(?:fonts?|шрифты)\//i.test(file.relativePath)
}

/** Семейство и начертание определяет libass по таблицам шрифта, имя файла может быть произвольным. */
export function seasonFontGroup(files: readonly MediaDocument[]) {
  const fonts = files.filter((f) => isSeasonFont(f) && /\.(ttf|otf)$/i.test(f.relativePath)).map((f) => f.id)
  if (!fonts.length) { return [] }
  const tracks = files.filter((f) => /\.(ass|ssa)$/i.test(f.relativePath)).map((f) => f.id)
  return tracks.length ? [{ tracks, fonts }] : []
}
