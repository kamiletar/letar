import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export function fixture(run) {
  const root = mkdtempSync(join(tmpdir(), 'letar-skills-'))
  const dir = join(root, '.agents/skills/demo')
  mkdirSync(dir, { recursive: true })
  mkdirSync(join(root, 'scripts'))
  const put = (name, text) => writeFileSync(join(root, name), text)
  const scan = (check) => {
    const result = Bun.spawnSync([process.execPath, join(import.meta.dir, 'check-skill-' + check + '.mjs')], {
      cwd: root,
    })
    return [result.exitCode, result.stdout.toString() + result.stderr.toString()]
  }
  try {
    run({ root, put, scan, dir })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}
