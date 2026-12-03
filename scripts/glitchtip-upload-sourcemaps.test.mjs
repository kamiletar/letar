import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function runUploader(mode) {
  const root = mkdtempSync(join(tmpdir(), 'glitchtip-upload-'))
  try {
    const scriptsDir = join(root, 'scripts')
    const staticDir = join(root, 'apps', 'example', '.next', 'static', 'chunks')
    const sentryDir = join(root, 'node_modules', '@sentry', 'cli')
    const map = join(staticDir, 'chunk.js.map')
    const chunk = join(staticDir, 'chunk.js')
    for (const dir of [scriptsDir, staticDir, sentryDir]) { mkdirSync(dir, { recursive: true }) }
    copyFileSync(new URL('./glitchtip-upload-sourcemaps.mjs', import.meta.url), join(scriptsDir, 'upload.mjs'))
    writeFileSync(join(sentryDir, 'index.js'), 'exports.SentryCli = { getPath: () => process.execPath }')
    writeFileSync(chunk, '// chunk')
    writeFileSync(map, '{}')

    // Node исполняет файл sourcemaps вместо одноимённой команды Sentry CLI.
    writeFileSync(
      join(root, 'sourcemaps'),
      `
      const [step, ...args] = process.argv.slice(2)
      console.log('stub:', step, ...args)
      if (step === 'inject') process.exit(process.env.STUB_MODE === 'inject-failure' ? 8 : 0)
      if (process.env.STUB_MODE === 'signal') process.kill(process.pid, 'SIGTERM')
      if (process.env.STUB_MODE === 'timeout') {
        process.on('SIGTERM', () => {})
        setInterval(() => {}, 1000)
      } else {
        process.exit(process.env.STUB_MODE === 'failure' ? 7 : 0)
      }
    `,
    )

    const result = spawnSync('node', [join(scriptsDir, 'upload.mjs'), 'example', 'test-sha'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 5000,
      env: {
        ...process.env,
        GLITCHTIP_SOURCEMAPS_AUTH_TOKEN: 'test-token',
        GLITCHTIP_SOURCEMAPS_TIMEOUT_MS: '500',
        STUB_MODE: mode,
      },
    })
    expect(result.error).toBeUndefined()
    return { ...result, mapExists: existsSync(map), chunkExists: existsSync(chunk) }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('успешная загрузка удаляет карты и сохраняет JS', () => {
  const result = runUploader('success')
  expect(result.status).toBe(0)
  expect(result.stdout).toContain('stub: upload --release test-sha')
  expect(result.stdout).toContain('готово (release=test-sha)')
  expect(result.mapExists).toBe(false)
  expect(result.chunkExists).toBe(true)
})

test.each([
  ['failure', /upload.*кодом 7/],
  ['timeout', /upload.*таймаут 500 мс/],
])('ошибка %s возвращает отказ для ветки очистки деплоя', (mode, reason) => {
  const result = runUploader(mode)
  expect(result.status).toBe(1)
  expect(result.stderr).toMatch(reason)
  expect(result.stdout).not.toContain('готово')
  expect(result.mapExists).toBe(true)
})

test.skipIf(process.platform === 'win32')('SIGTERM дочернего процесса возвращает отказ', () => {
  const result = runUploader('signal')
  expect(result.status).toBe(1)
  expect(result.stderr).toMatch(/upload.*SIGTERM/)
  expect(result.stdout).not.toContain('готово')
})

test('при ошибке inject загрузка не начинается', () => {
  const result = runUploader('inject-failure')
  expect(result.status).toBe(1)
  expect(result.stderr).toMatch(/inject.*кодом 8/)
  expect(result.stdout).not.toContain('stub: upload')
})
