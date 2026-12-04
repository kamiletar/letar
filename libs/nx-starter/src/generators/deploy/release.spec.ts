import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { parseReleaseStatus, releaseIdentity, runRelease, sourceState } from './files/release.mjs'

const profile = {
  schemaVersion: 1,
  projectId: 'portfolio',
  environment: 'preview',
  ssh: { host: 'vps.example.test', user: 'ubuntu', port: 22, identity: 'agent' },
  access: { mode: 'tunnel', proxy: 'none' },
  database: 'none',
}
const manifest = { schemaVersion: 1, project: 'web', dockerfile: 'deploy/Dockerfile', compose: 'deploy/compose.yaml' }
const source = 'a'.repeat(40)
const imageId = 'sha256:' + 'b'.repeat(64)
const composeHash = 'c'.repeat(64)
const status = [
  'LETAR_RELEASE_V1',
  'active\t' + 'd'.repeat(64),
  'activeSha\t' + source,
  'activeImage\t' + imageId,
  'previous\t-',
  'previousSha\t-',
  'previousImage\t-',
  'updatedAt\t2026-12-04T10:00:00Z',
  'health\thealthy',
  'address\t127.0.0.1:3012',
  'LETAR_RELEASE_END',
].join('\n')

describe('выпуск приложения без БД', () => {
  it('привязывает подтверждение к ревизии, образу и параметрам Compose', () => {
    const id = releaseIdentity(source, imageId, composeHash, 3012)
    expect(id).toBe(releaseIdentity(source, imageId, composeHash, 3012))
    expect(id).not.toBe(releaseIdentity(source, imageId, composeHash, 3013))
    expect(id).not.toBe(releaseIdentity('d'.repeat(40), imageId, composeHash, 3012))
    expect(() => releaseIdentity(source, imageId, composeHash, '0; id')).toThrow('Порт приложения')
  })

  it('передаёт режим базы и подтверждение совместимости и читает результат миграции', async () => {
    const backup = 'a'.repeat(64)
    const active = 'd'.repeat(64)
    const payload = status.replace(
      'LETAR_RELEASE_END',
      [
        'dbPhase\tmigrated',
        'dbRelease\t' + active,
        'dbBackup\t' + backup,
        'LETAR_RELEASE_END',
      ].join('\n'),
    )
    const exec = vi.fn(async (_command: string, _args: string[]) => ({ code: 0, stdout: payload }))
    const selected = { ...profile, database: 'postgres-external', databaseName: 'customer_app' }
    const result = await runRelease(manifest, selected, { interactive: false }, 'status', undefined, exec)
    expect(exec.mock.calls[0][1].at(-1)).toMatch(
      /status portfolio-preview (?:- ){6}postgres-external customer_app - preview$/,
    )
    expect(result.database).toEqual({ phase: 'migrated', release: active, backupSha256: backup })
    expect(releaseIdentity(source, imageId, composeHash, 3012, [selected.database, selected.databaseName, active]))
      .not.toBe(releaseIdentity(source, imageId, composeHash, 3012, [selected.database, selected.databaseName, '-']))
  })

  it('использует чистый Git SHA только из корня самостоятельного проекта', async () => {
    const root = mkdtempSync(join(tmpdir(), 'letar-release-git-'))
    const nested = join(root, 'nested')
    mkdirSync(nested)
    writeFileSync(join(nested, 'source.txt'), 'tracked')
    const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
    git('init', '-q')
    git('add', '--', 'nested/source.txt')
    git(
      '-c',
      'user.name=Release Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      '-c',
      'commit.gpgSign=false',
      'commit',
      '-qm',
      'Fixture',
    )
    expect(await sourceState(root)).toBe(git('rev-parse', 'HEAD'))
    expect(await sourceState(nested)).toBeUndefined()
    writeFileSync(join(nested, 'source.txt'), 'dirty')
    expect(await sourceState(root)).toBeUndefined()
  })

  it('передаёт только выбранный архив и возвращает состояние с сервера', async () => {
    const exec = vi.fn(async (_command: string, _args: string[], _input: string) => ({ code: 0, stdout: status }))
    const archive = { file: 'C:/fixtures/release archive.tar', sha: 'e'.repeat(64) }
    const data = {
      source,
      imageId,
      id: releaseIdentity(source, imageId, composeHash, 3012),
      archive,
      port: 3012,
      imageSignature: 'f'.repeat(64),
    }
    const result = await runRelease(manifest, profile, { interactive: false }, 'apply', data, exec)
    const [binary, args, stdin] = exec.mock.calls[0]
    expect(binary).toBe('ssh')
    expect(stdin).toBe(archive.file)
    expect(args).toContain('StrictHostKeyChecking=yes')
    expect(args.at(-1)).toContain(`-- apply portfolio-preview ${data.id}`)
    expect(result).toMatchObject({ active: { sha: source, imageId }, address: '127.0.0.1:3012', health: 'healthy' })
    expect(() => parseReleaseStatus('incomplete')).toThrow('полный статус')
  })
})
