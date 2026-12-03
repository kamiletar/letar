import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const deployScript = readFileSync(new URL('../deploy-affected.sh', import.meta.url), 'utf8')
const typecheck = deployScript.split('  # PLAN-INFRA-1.md §19.1 Трек 1 — блокирующий гейт типов.')[1]
  ?.split('  # Check for build output')[0].replace(/^.*\n/, '')

function runTypecheck(staging, showProject, result) {
  expect(typecheck).toBeTruthy()
  const script = `
    nx() {
      if [[ "$1" == show ]]; then
        printf '%s\\n' "$PROJECT_JSON"
        return
      fi
      printf 'nx %s %s\\n' "$1" "$2"
      return "$NX_RESULT"
    }
    bun() { echo true; }
    phase_marker() { echo "phase $*"; }
    for app in form-example; do
      ${typecheck}
      echo 'дальше идёт релиз'
    done
    printf 'сбои: %s\\n' "\x24{FAILED_APPS[*]}"
  `
  const output = spawnSync('bash', ['-c', script], {
    encoding: 'utf8',
    env: { ...process.env, STAGING: staging, PROJECT_JSON: showProject, NX_RESULT: result },
  })
  expect(output.status).toBe(0)
  return output.stdout
}

test.each(['false', 'true'])('STAGING=%s запускает проверку типов', (staging) => {
  const output = runTypecheck(staging, '{"targets":{"typecheck:tsgo":{}}}', '0')
  expect(output).toContain('nx typecheck:tsgo form-example')
  expect(output).toContain('дальше идёт релиз')
})

test('резервный SSH останавливает релиз при ошибке проверки типов', () => {
  const output = runTypecheck('false', '{"targets":{"typecheck":{}}}', '1')
  expect(output).toContain('nx typecheck form-example')
  expect(output).toContain('phase build fail')
  expect(output).toContain('сбои: form-example')
  expect(output).not.toContain('дальше идёт релиз')
})

test.each(['a', 'b'])('ревизия %s запускает сборку только при совпадении HEAD', (requested) => {
  const guard = deployScript.split('# Deploy MCP выбирает маршрут и проверяет staging-гейт для этой же ревизии.')[1]
    ?.split('# Step 3: Install dependencies')[0]
  expect(guard).toBeTruthy()
  for (const current of ['a', 'b']) {
    const result = spawnSync('bash', ['-c', `git() { printf '%s\\n' "$CURRENT_SHA"; }\n${guard}\necho 'INSTALL'`], {
      encoding: 'utf8',
      env: { ...process.env, TARGET_SHA: requested.repeat(40), CURRENT_SHA: current.repeat(40) },
    })
    if (current === requested) {
      expect(result.status).toBe(0)
      expect(result.stdout).toContain('INSTALL')
    } else {
      expect(result.status).toBe(1)
      expect(result.stdout).toContain('Ревизия сменилась')
      expect(result.stdout).not.toContain('INSTALL')
    }
  }
})
