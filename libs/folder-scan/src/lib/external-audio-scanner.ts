/**
 * Сканер внешних аудиофайлов — поиск MKA/M4A/FLAC и др. в папках рядом с видео
 *
 * Поддерживает:
 * - Несколько папок аудио (Rus Sound/, Eng Dub/, Audio/ и т.д.)
 * - Fuzzy matching аудио к эпизодам по имени файла
 * - Получение информации о кодеке через FFprobe
 */

import { execFile } from 'child_process'
export { detectLanguageFromFolder } from './matcher'
import path from 'path'
import { promisify } from 'util'

import { bracketGroup, type TrackIssue } from './matcher'
import { scanTrackFiles } from './track-files'
export { fuzzyMatchToVideo, normalizeLanguageCode } from './matcher'
import { createModuleLogger } from './logger'
import { AUDIO_EXTENSIONS } from './media-extensions'

const log = createModuleLogger('AudioScanner')
const execAsync = promisify(execFile)

/** Результат матчинга аудио */
export interface ExternalAudioMatch {
  /** Точная привязка для серий с одинаковым номером. */
  videoPath?: string
  /** Путь к файлу аудио */
  filePath: string
  /** Номер эпизода (null если не удалось определить) */
  episodeNumber: number | null
  /** Код языка (ru, en, ja, und) */
  language: string
  /** Название дорожки */
  title: string
  /** Название папки-группы (озвучки) */
  groupName: string
  /** Кодек (aac, opus, flac и т.д.) */
  codec: string
  /** Количество каналов (2, 6, 8) */
  channels: number
  /** Битрейт в bps */
  bitrate: number
}

/** Результат сканирования */
export interface ExternalAudioScanResult {
  /** Найденные папки аудио */
  audioDirs: string[]
  /** Сматченные аудиофайлы */
  audioTracks: ExternalAudioMatch[]
  /** Несматченные файлы (для warning в UI) */
  unmatchedFiles: string[]
  issues?: TrackIssue[]
}

/**
 * Извлечь имя группы из квадратных скобок в имени папки аудио
 * Например: "RUS Sound [badPuss]" → "badPuss", "[negaushi]" → "negaushi"
 *
 * Ищет ТОЛЬКО в basename папки, чтобы не подхватить скобки из родительского пути
 * (например [BDRip] или [1080p] из имени аниме)
 */
export function extractGroupNameFromAudioDir(audioDir: string): string | undefined {
  const baseName = path.basename(audioDir)
  return bracketGroup(baseName)
}

export function extractTitleFromAudioFilename(fileName: string): string | null {
  const ext = path.extname(fileName) // .mka, .m4a, etc.
  const nameWithoutExt = path.basename(fileName, ext)

  // Паттерн 1: .[название].ext — название в квадратных скобках
  const bracketMatch = nameWithoutExt.match(/\.\[([^\]]+)\]$/)
  if (bracketMatch) {
    return bracketMatch[1]
  }

  // Паттерн 2: .suffix.ext — суффикс после последней точки
  const lastDotIndex = nameWithoutExt.lastIndexOf('.')
  if (lastDotIndex > 0) {
    const suffix = nameWithoutExt.slice(lastDotIndex + 1).trim()
    // Проверяем что суффикс не похож на технические данные (не "x264", не "FLAC", etc.)
    const technicalSuffixes = ['x264', 'x265', 'hevc', 'av1', 'flac', 'aac', 'opus', 'dts', 'ac3', 'bdremux', 'bdrip']
    if (suffix.length >= 2 && !technicalSuffixes.includes(suffix.toLowerCase())) {
      return suffix
    }
  }

  return null
}

async function probeAudioFile(
  filePath: string,
): Promise<{ codec: string; channels: number; bitrate: number; language: string }> {
  try {
    const { stdout } = await execAsync(
      'ffprobe',
      ['-v', 'quiet', '-print_format', 'json', '-show_streams', '-select_streams', 'a:0', filePath],
    )

    const data = JSON.parse(stdout)
    const stream = data.streams?.[0]

    if (!stream) {
      return { codec: 'unknown', channels: 2, bitrate: 0, language: 'und' }
    }

    return {
      codec: stream.codec_name || 'unknown',
      channels: stream.channels || 2,
      bitrate: parseInt(stream.bit_rate || '0', 10),
      language: stream.tags?.language || 'und',
    }
  } catch (e) {
    log.warn('FFprobe error', { file: filePath, error: String(e) })
    return { codec: 'unknown', channels: 2, bitrate: 0, language: 'und' }
  }
}

/**
 * Сканировать папку на внешние аудиофайлы
 *
 * @param videoFolderPath Путь к папке с видеофайлами
 * @param videoFiles Список видеофайлов с номерами эпизодов
 */
export async function scanForExternalAudio(
  videoFolderPath: string,
  videoFiles: Array<{ path: string; episodeNumber: number }>,
): Promise<ExternalAudioScanResult> {
  const { tracks, dirs, issues, unmatchedFiles } = await scanTrackFiles(videoFolderPath, videoFiles, AUDIO_EXTENSIONS)
  const audioTracks: ExternalAudioMatch[] = []
  for (const track of tracks) {
    const info = await probeAudioFile(track.id)
    const groupName = track.groupName ?? ''
    audioTracks.push({
      ...info,
      filePath: track.id,
      videoPath: track.videoId,
      episodeNumber: track.episodeNumber,
      language: track.language === 'und' ? info.language : track.language,
      groupName,
      title: track.suffix?.group || extractTitleFromAudioFilename(path.basename(track.id)) || groupName,
    })
  }
  return { audioDirs: dirs, audioTracks, issues, unmatchedFiles }
}
