import { expect, test } from 'bun:test'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const checker = fileURLToPath(new URL('./check-doc-counts.mjs', import.meta.url))

test('doc-counts отличает сбой пайплайна от расхождения и нулевого результата', () => {
  const root = mkdtempSync(join(tmpdir(), 'letar-doc-counts-'))
  try {
    const scripts = join(root, 'scripts')
    const docs = join(root, '.claude', 'docs')
    mkdirSync(scripts)
    mkdirSync(docs, { recursive: true })
    const entry = join(scripts, 'check-doc-counts.mjs')
    copyFileSync(checker, entry)
    writeFileSync(join(root, 'input.txt'), 'abc\n')
    const cases = [
      ['сбой', 'false | wc -l', 0],
      ['расхождение', "printf '2\\n'", 3],
      ['ноль', `{ grep -l 'xyz' input.txt || [ "$?" -eq 1 ]; } | wc -l`, 0],
    ]
    for (const [name, cmd, count] of cases) {
      const marker = JSON.stringify({ cmd, expect: count })
      writeFileSync(join(docs, `${name}.md`), `<!-- doc-count: ${marker} -->\n`)
    }

    const result = Bun.spawnSync([process.execPath, entry], { cwd: root })
    const diagnostics = result.stderr.toString()
    expect(result.exitCode).toBe(1)
    expect(diagnostics).toContain('сбой.md:1 — команда упала')
    expect(diagnostics).toContain('расхождение.md:1 — расхождение')
    expect(diagnostics).not.toContain('ноль.md')
    expect(diagnostics).toContain('Расхождений: 1, ошибок проверки: 1')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
