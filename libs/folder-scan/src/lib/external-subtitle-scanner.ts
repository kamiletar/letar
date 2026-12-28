/**
 * Сканер внешних субтитров — поиск ASS/SRT/VTT файлов в папках рядом с видео
 *
 * Поддерживает:
 * - Несколько папок субтитров (Rus Sub/, Eng Sub/, Subs/ и т.д.)
 * - Fuzzy matching субтитров к эпизодам по имени файла
 * - Автоматический поиск шрифтов для ASS
 * - Warning для несматченных файлов
 */

import { readdir } from 'fs/promises'
import path from 'path'
import { bracketGroup, type TrackIssue } from './matcher'
import { scanTrackFiles } from './track-files'
export { fuzzyMatchToVideo, normalizeLanguageCode } from './matcher'
import { createModuleLogger } from './logger'
import { FONT_EXTENSIONS, SUBTITLE_EXTENSIONS } from './media-extensions'
import { getSubtitleInfo } from './subtitle-parser'
import type { SubtitleType } from './subtitle-type'

const log = createModuleLogger('SubtitleScanner')

/** Паттерны папок субтитров (case-insensitive) */
const SUBTITLE_FOLDER_PATTERNS = [
  'rus sub',
  'eng sub',
  'jpn sub',
  'subs',
  'sub',
  'subtitles',
  'russian',
  'english',
  'japanese',
  'субтитры',
  'надпис',
  'рус',
]

/** Паттерны папок шрифтов (case-insensitive) */
const FONT_FOLDER_PATTERNS = ['fonts', 'font', 'шрифты']

/**
 * Тип субтитров — реэкспорт единого источника (`./subtitle-type`).
 * Классификатор там же и работает одинаково для внешних файлов и встроенных дорожек.
 */
export type { SubtitleType }

/** Результат матчинга субтитра */
export interface ExternalSubtitleMatch {
  /** Точная привязка для серий с одинаковым номером. */
  videoPath?: string
  /** Путь к файлу субтитров */
  filePath: string
  /** Код языка (ru, en, ja, und) */
  language: string
  /** Название дорожки */
  title: string
  /** Формат (ass, srt, vtt) */
  format: 'ass' | 'srt' | 'vtt' | 'ssa'
  /** Номер эпизода (null если не удалось определить) */
  episodeNumber: number | null
  /** Имена шрифтов из ASS файла */
  fontNames: string[]
  /** Найденные файлы шрифтов */
  matchedFonts: Array<{
    name: string
    path: string
  }>
  /** Название группы субтитров (из квадратных скобок в имени папки) */
  groupName?: string
  /** Тип субтитров (полные, надписи, песни) */
  subtitleType: SubtitleType
}

/** Результат сканирования */
export interface ExternalSubtitleScanResult {
  /** Найденные папки субтитров */
  subsDirs: string[]
  /** Найденные папки шрифтов */
  fontsDirs: string[]
  /** Сматченные субтитры */
  subtitles: ExternalSubtitleMatch[]
  /** Несматченные файлы (для warning в UI) */
  unmatchedFiles: string[]
  issues?: TrackIssue[]
}

export function isSubtitleFolder(dirName: string): boolean {
  const lower = dirName.toLowerCase()
  return SUBTITLE_FOLDER_PATTERNS.some((pattern) => lower.includes(pattern))
}

/**
 * Проверить является ли директория папкой шрифтов
 */
export function isFontFolder(dirName: string): boolean {
  const lower = dirName.toLowerCase()
  return FONT_FOLDER_PATTERNS.some((pattern) => lower === pattern || lower.includes(pattern))
}

/**
 * Найти папки шрифтов внутри директории
 */
async function findFontFolders(dir: string): Promise<string[]> {
  const fontDirs: string[] = []

  try {
    const entries = await readdir(dir, { withFileTypes: true })

    for (const entry of entries) {
      if (entry.isDirectory() && isFontFolder(entry.name)) {
        fontDirs.push(path.join(dir, entry.name))
      }
    }
  } catch (e: unknown) {
    log.warn(`[ExternalSubScanner] Cannot read dir for fonts: ${dir}`, e as Record<string, unknown>)
  }

  return fontDirs
}

/**
 * Собрать все шрифты из папок
 */
async function collectFonts(fontDirs: string[]): Promise<Map<string, string>> {
  /** Map: lowercase fontName → filePath */
  const fonts = new Map<string, string>()

  for (const fontDir of fontDirs) {
    try {
      const entries = await readdir(fontDir, { withFileTypes: true })

      for (const entry of entries) {
        if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase()
          if (FONT_EXTENSIONS.has(ext)) {
            const fontPath = path.join(fontDir, entry.name)
            // Используем имя файла без расширения как ключ
            const fontName = path.basename(entry.name, ext).toLowerCase()
            fonts.set(fontName, fontPath)
          }
        }
      }
    } catch (e: unknown) {
      log.warn(`[ExternalSubScanner] Cannot read font dir: ${fontDir}`, e as Record<string, unknown>)
    }
  }

  return fonts
}

/**
 * Матчить имена шрифтов из ASS к файлам
 */
export function matchFontsToFiles(
  fontNames: string[],
  availableFonts: Map<string, string>,
): Array<{ name: string; path: string }> {
  const matched: Array<{ name: string; path: string }> = []

  for (const fontName of fontNames) {
    const lowerName = fontName.toLowerCase()

    // Точный матч
    const exactMatch = availableFonts.get(lowerName)
    if (exactMatch) {
      matched.push({ name: fontName, path: exactMatch })
      continue
    }

    // Частичный матч (имя шрифта содержится в имени файла или наоборот)
    for (const [fileName, filePath] of availableFonts) {
      if (fileName.includes(lowerName) || lowerName.includes(fileName)) {
        matched.push({ name: fontName, path: filePath })
        break
      }
    }
  }

  return matched
}

/**
 * Извлечь имя группы из квадратных скобок в пути к папке субтитров
 * Например: "D:/Anime/RUS Subs [Yakusub Studio]/file.ass" → "Yakusub Studio"
 *
 * Ищет [GroupName] в имени папки субтитров и родительских папках subsDir
 */
export function extractGroupNameFromSubsDir(subsDir: string): string | undefined {
  // Нормализуем путь
  const normalized = subsDir.replace(/\\/g, '/')
  const parts = normalized.split('/')

  // Ищем квадратные скобки в частях пути (от конца к началу)
  for (let i = parts.length - 1; i >= 0; i--) {
    const match = bracketGroup(parts[i])
    if (match) {
      return match
    }
  }

  return undefined
}

/**
 * Сканировать папку на внешние субтитры
 *
 * @param videoFolderPath Путь к папке с видеофайлами
 * @param videoFiles Список видеофайлов с номерами эпизодов
 */
export async function scanForExternalSubtitles(
  videoFolderPath: string,
  videoFiles: Array<{ path: string; episodeNumber: number }>,
): Promise<ExternalSubtitleScanResult> {
  const { tracks, dirs, issues, unmatchedFiles } = await scanTrackFiles(
    videoFolderPath,
    videoFiles,
    SUBTITLE_EXTENSIONS,
  )
  const roots = new Set([path.resolve(videoFolderPath)])
  for (const dir of dirs) {
    let current = path.resolve(dir)
    while (!roots.has(current) && current !== path.dirname(current)) {
      roots.add(current)
      current = path.dirname(current)
    }
  }
  const fontsDirs = (await Promise.all([...roots].map(findFontFolders))).flat()
  const fonts = await collectFonts(fontsDirs)
  const subtitles: ExternalSubtitleMatch[] = []
  for (const track of tracks) {
    try {
      const info = getSubtitleInfo(track.id)
      subtitles.push({
        filePath: track.id,
        videoPath: track.videoId,
        episodeNumber: track.episodeNumber,
        groupName: track.groupName,
        language: track.language === 'und' ? info.language : track.language,
        title: track.suffix?.group || info.title,
        format: info.format as ExternalSubtitleMatch['format'],
        subtitleType: track.subtitleType ?? 'full',
        fontNames: info.fontNames,
        matchedFonts: info.format === 'ass' || info.format === 'ssa' ? matchFontsToFiles(info.fontNames, fonts) : [],
      })
    } catch (error) {
      unmatchedFiles.push(track.id)
      log.warn('Не удалось прочитать субтитры', { error: String(error) })
    }
  }
  return { subsDirs: dirs, fontsDirs, subtitles, issues, unmatchedFiles }
}
