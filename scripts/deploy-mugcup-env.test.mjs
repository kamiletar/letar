import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const gitBash = join(process.env.ProgramFiles ?? 'C:/Program Files', 'Git/bin/bash.exe')
const bash = process.platform === 'win32' && existsSync(gitBash) ? gitBash : 'bash'

const deployScript = readFileSync(new URL('../deploy-affected.sh', import.meta.url), 'utf8')
const decrypt = deployScript
  .split('# Расшифровка SOPS-файла')[1]
  ?.split('# Токен для загрузки sourcemaps')[0]
  .replace(/^[^\n]*\n/, '')
  .replace('/home/deploy/mugcup-stihi/prepare-web-env.sh', '\x24MUGCUP_TEST_HELPER')

function run({ app = 'mugcup', server = 's2', staging = 'false', failure = '' } = {}) {
  expect(decrypt).toBeTruthy()
  const directory = mkdtempSync(join(tmpdir(), 'deploy-mugcup-env-'))
  const helper = join(directory, 'overlay.sh')
  const envFile = join(directory, '.env.docker')
  const marker = join(directory, 'helper-called')
  try {
    writeFileSync(envFile, 'CURRENT=preserve\n', { mode: 0o600 })
    writeFileSync(join(directory, '.env.docker.enc'), 'BASE=keep\n')
    if (failure !== 'missing') {
      writeFileSync(
        helper,
        '#!/bin/bash\nprintf called > "$MUGCUP_TEST_MARKER"\ncat "$1"\nprintf "MUGCUP_STIHI_ENABLED=true\\n"\n[[ "$MUGCUP_TEST_FAILURE" != helper ]]\n',
        { mode: 0o700 },
      )
    }

    const result = spawnSync(
      bash,
      ['-c', [
        'sops() { if [[ "$MUGCUP_TEST_FAILURE" == decrypt ]]; then printf "INCOMPLETE=1\\n"; return 1; fi; cat "\x24{!#}"; }',
        decrypt,
        'decrypt_sops_env "$MUGCUP_TEST_DIR" "$MUGCUP_TEST_APP"',
      ].join('\n')],
      {
        encoding: 'utf8',
        env: {
          ...process.env,
          SERVER_NAME: server,
          STAGING: staging,
          ENV_FILE_NAME: '.env.docker',
          SOPS_AGE_KEY_FILE: 'fixture-key',
          MUGCUP_TEST_APP: app,
          MUGCUP_TEST_DIR: directory.replaceAll('\\', '/'),
          MUGCUP_TEST_HELPER: helper.replaceAll('\\', '/'),
          MUGCUP_TEST_MARKER: marker.replaceAll('\\', '/'),
          MUGCUP_TEST_FAILURE: failure,
        },
      },
    )
    return {
      status: result.status,
      env: readFileSync(envFile, 'utf8'),
      helperCalled: statSync(marker, { throwIfNoEntry: false }) !== undefined,
    }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

test('боевая выкладка MugCup на s2 накладывает веб-окружение Стихи.ру', () => {
  expect(run()).toEqual({ status: 0, env: 'BASE=keep\nMUGCUP_STIHI_ENABLED=true\n', helperCalled: true })
})

test.each([
  { app: 'archetest' },
  { server: 's1' },
  { staging: 'true' },
])('вне production MugCup на s2 подгрузка не вызывается: %j', (target) => {
  expect(run(target)).toEqual({ status: 0, env: 'BASE=keep\n', helperCalled: false })
})

test.each(['missing', 'helper', 'decrypt'])('сбой подгрузки %s сохраняет прежний env и останавливает шаг', (failure) => {
  expect(run({ failure })).toEqual({
    status: 1,
    env: 'CURRENT=preserve\n',
    helperCalled: failure !== 'missing',
  })
})
