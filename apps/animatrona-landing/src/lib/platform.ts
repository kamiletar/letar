/** В одном репозитории публикуются несколько продуктов. */
export function releaseVersion(tag: string) {
  return tag.replace(/^(?:animatrona(?:-folder-player)?-)?v(?=\d)/, '')
}

/** На Mac нужен выбор процессора. Мобильным устройствам не предлагаем установщик для ПК. */
export function directPlatform(ua: string) {
  if (/android|iphone|ipad|mobile|windows phone/i.test(ua)) { return null }
  if (/windows nt/i.test(ua)) { return 'windows' }
  if (/linux x86_64/i.test(ua)) { return 'linux' }
  return null
}
