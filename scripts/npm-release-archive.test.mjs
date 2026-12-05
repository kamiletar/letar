import { expect, test } from 'bun:test'
import { loadRegistry } from './check-npm-package-integrity.mjs'
import { checkArchiveListing, sameVersionPrerequisite } from './npm-release-archive.mjs'

const { packages } = loadRegistry()
const nx = packages.find(({ tag }) => tag === 'nx-starter')
const create = packages.find(({ tag }) => tag === 'create-letar')
const version = '0.3.0'
const pack = {
  name: create.name,
  version,
  files: ['package.json', 'LICENSE', 'README.md', 'CHANGELOG.md', 'cli.js'].map((path) => ({ path })),
}

test('разрешает точное unscoped-имя CLI из реестра', () => {
  expect(() => checkArchiveListing(pack, create, version)).not.toThrow()
  expect(() => checkArchiveListing({ ...pack, name: 'other-cli' }, create, version)).toThrow('не совпадает')
  expect(() => checkArchiveListing({ ...pack, files: pack.files.slice(0, -1) }, create, version)).toThrow('cli.js')
})

test('проверяет обязательную упаковку генераторов и отдельный env-шаблон', () => {
  const files = [...pack.files, ...nx.requiredArchiveFiles.map((path) => ({ path }))]
  const starter = { name: nx.name, version, files: [...files, { path: nx.archiveTemplates[0] }] }
  expect(() => checkArchiveListing(starter, nx, version)).not.toThrow()
  expect(() => checkArchiveListing({ ...starter, files: [...files, { path: '.env.example' }] }, nx, version))
    .toThrow('секретный формат')
})

test('создание проекта закрепляет точную версию опубликованного раньше плагина', () => {
  expect(sameVersionPrerequisite(packages, create, () => version)).toEqual(nx)
  expect(sameVersionPrerequisite(packages, nx, () => version)).toBeUndefined()
  expect(() => sameVersionPrerequisite([create, nx], create, () => version)).toThrow('порядок')
  expect(() => sameVersionPrerequisite(packages, nx, (item) => item.tag === 'nx-starter' ? '0.2.0' : version))
    .toThrow('должны совпадать')
})
