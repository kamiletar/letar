/** Сетевые источники остаются в клиенте Mobile. */
export function localSource(videoSource: string, audioSource?: string) {
  if (
    !videoSource.startsWith('content://') || (audioSource !== undefined && !audioSource.startsWith('content://'))
  ) { throw new Error('Ожидался файл из выбранной папки') }
  return audioSource ? { videoSource, audioSource } : { videoSource }
}
export function seekTarget(seconds: number, duration: number) {
  return Math.max(0, Math.min(seconds, duration))
}
export function playbackFailure(code: string) {
  switch (code) {
    case '2005':
    case '2006':
      return 'Файл недоступен. Выберите папку заново.'
    case '3001':
    case '3002':
      return 'Не удалось прочитать данные. Проверьте целостность файла.'
    case '3003':
    case '3004':
    case '4005':
    case '4004':
      return 'Формат не поддерживается устройством.'
    default:
      return 'Ошибка воспроизведения. Попробуйте другую дорожку или серию.'
  }
}
