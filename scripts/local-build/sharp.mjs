import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const binding = '@img/sharp-linuxmusl-x64'
export const vips = '@img/sharp-libvips-linuxmusl-x64'

export function archive(packages, name) {
  const [spec, , , integrity] = packages[name] ?? []
  if (name === 'xlsx') {
    const url = spec?.slice(5)
    if (!/^https:\/\/cdn\.sheetjs\.com\/xlsx-(\d+\.\d+\.\d+)\/xlsx-\1\.tgz$/.test(url)) {
      throw Error('Источник SheetJS')
    }
    return { url, integrity: packages.xlsx.at(-1) }
  }
  const version = spec?.slice(name.length + 1)
  if (
    ![binding, vips].includes(name) || !/^\d+\.\d+\.\d+$/.test(version) || spec !== name + '@' + version
  ) { throw Error('Пакет ' + name) }
  const parent = name === binding ? 'sharp' : binding
  if (packages[parent][2].optionalDependencies[name] !== version) { throw Error('Несовместимый ' + name) }
  return { url: 'https://registry.npmjs.org/' + name + '/-/' + name.split('/')[1] + '-' + version + '.tgz', integrity }
}

// Один кеш архивов. Хеш проверяется в том числе при повторном чтении.
export async function lockedArchive(packages, name, cache) {
  const { url, integrity } = archive(packages, name)
  if (!/^sha512-[A-Za-z0-9+/]{86}==$/.test(integrity)) { throw Error('Нет SHA-512 ' + name) }
  mkdirSync(cache, { recursive: true })
  const file = join(cache, createHash('sha256').update(integrity).digest('hex') + '.tgz')
  const hit = existsSync(file)
  let data
  if (hit) { data = readFileSync(file) }
  else {
    const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(60000) })
    if (!res.ok) { throw Error(name + ' HTTP ' + res.status) }
    data = Buffer.from(await res.arrayBuffer())
  }
  if ('sha512-' + createHash('sha512').update(data).digest('base64') !== integrity) { throw Error('SHA-512 ' + name) }
  if (!hit) { writeFileSync(file, data) }
  return data
}

export async function nativeImage(packages, cache, run, docker) {
  const dir = join(run, 'musl')
  mkdirSync(dir, { recursive: true })
  const hash = createHash('sha256')
  const lines = ['FROM scratch AS archives']
  for (const name of [binding, vips]) {
    const slug = name.split('/')[1]
    const bytes = await lockedArchive(packages, name, cache)
    hash.update(bytes)
    writeFileSync(join(dir, slug + '.tgz'), bytes)
    lines.push('ADD ' + slug + '.tgz /' + slug + '/')
  }
  // Никаких команд из npm-архивов. Из package берём только содержимое пакета.
  lines.push('FROM scratch')
  for (const name of [binding, vips]) {
    const slug = name.split('/')[1]
    lines.push('COPY --from=archives /' + slug + '/package/ /modules/' + slug + '/')
  }
  const recipe = lines.join('\n')
  const image = 'letar-local-native:' + hash.update(recipe).digest('hex').slice(0, 16)
  writeFileSync(join(dir, 'Dockerfile'), recipe)
  if (!docker('image', 'ls', '--quiet', image)) {
    docker(
      'build',
      '--network=none',
      '--progress=plain',
      '-t',
      image,
      dir,
    )
  }
  return image
}
