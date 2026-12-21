// Снимок общих названий и определений для автономной страницы file://.
// Для обновления запустите bun apps/archetest/docs/team-brief/catalog.mjs.
import { writeFile } from 'node:fs/promises'
import en from '../../messages/en.json'
import ru from '../../messages/ru.json'
import { getScaleName } from '../../src/app/[locale]/_data/personality-types'
import { getProfileDefinitionKey } from '../../src/app/[locale]/_lib/profile-sections'
import { axes } from '../../src/app/[locale]/together/overlay'

export function catalog() {
  const names = {}, definitions = {}
  for (const code of axes('all')) {
    const label = (opts) => [true, false].map((isRu) => getScaleName(code, opts, isRu))
    names[code] = label({ audience: 'user' })
    if (axes('both').includes(code)) { names[code].push(...label({ audience: 'construct', triadAlias: true })) }
    definitions[code] = [ru, en].map((messages) =>
      getProfileDefinitionKey(code).split('.').reduce((obj, key) => obj[key], messages.profileSections)
    )
  }
  return { names, definitions }
}

if (import.meta.main) {
  const data = JSON.stringify(catalog(), null, 2)
  await writeFile(
    new URL('catalog.js', import.meta.url),
    '// Справочник для просмотра с диска, обновляется через catalog.mjs.\nglobalThis.teamCatalog = ' + data + '\n',
  )
}
