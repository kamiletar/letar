import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { type BrokerRequest, createInference } from './inference.js'
import { createSkillSelection } from './skills.js'

let root: string
const location = 'libs/demo/new.ts'
const rule = '.claude/rules/demo.md'
const nested = 'libs/demo/AGENTS.md'
const request = {
  query: 'Как написать сценарий Playwright для покупки и подтверждения заказа в WebKit?',
  paths: [location],
}
const signal = () => new AbortController().signal

async function file(path: string, body: string) {
  await mkdir(dirname(join(root, path)), { recursive: true })
  await writeFile(join(root, path), body)
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'letar-skills-'))
  execFileSync('git', ['init', '-q', '--template='], { cwd: root })
  for (const name of ['e2e-test-writer', ...Array.from({ length: 9 }, (_, i) => `playwright-${i}`), 'manual']) {
    const flags = name === 'manual' ? '\ndisable-model-invocation: true' : ''
    const engine = name === 'e2e-test-writer' ? ' в WebKit' : ''
    await file(
      `.agents/skills/${name}/SKILL.md`,
      `---\nname: ${name}\ndescription: Playwright сценарий покупки и подтверждения заказа${engine}${flags}\n---\nРуководство.\n`,
    )
  }
  await file(rule, 'Правило проекта.')
  await file(nested, 'Правило пакета.')
  await file('libs/private/AGENTS.md', 'Личные инструкции.')
  await file('.gitmodules', '[submodule "private"]\n\tpath = libs/private\n\turl = ../private\n')
  execFileSync('git', ['add', '--', '.'], { cwd: root })
})
afterEach(async () => rm(root, { recursive: true, force: true }))

function choose(name: string) {
  return vi.fn(async (message: BrokerRequest) => ({
    id: message.id,
    status: 'ok',
    text: JSON.stringify({ status: 'ok', data: { name }, citations: [] }),
  }))
}

const rules = (_paths: string[], sources: ReadonlyMap<string, string>) => [...sources.keys()]

it('сортирует восемь разрешённых навыков устойчиво и принимает только имя из списка', async () => {
  const invoke = choose('e2e-test-writer')
  const select = createSkillSelection(root, {
    infer: createInference({ root, enabled: true, invoke }).inferChecked,
    rules,
  })
  const selected = await select(request, signal())
  expect(selected).toMatchObject({
    status: 'ok',
    data: { name: 'e2e-test-writer', method: 'bm25', rules: [rule, nested] },
  })
  const candidates = (selected.data as { candidates: Array<{ name: string }> }).candidates
  expect(candidates).toHaveLength(8)
  expect(candidates.map(({ name }) => name)).not.toContain('manual')
  expect((await select(request, signal(), false)).data).toMatchObject({ candidates })
  expect(invoke).toHaveBeenCalledTimes(1)
  invoke.mockImplementation(choose('manual'))
  expect(await select(request, signal())).toMatchObject({ status: 'review', data: { name: null } })
}, 15_000)

it('на переводе сохраняет правила для нового файла и исключает приватный путь', async () => {
  const invoke = choose('NONE')
  const select = createSkillSelection(root, {
    infer: createInference({ root, enabled: true, invoke }).inferChecked,
    rules,
  })
  expect(await select({ ...request, query: 'Переведи фразу на английский.' }, signal())).toMatchObject({
    status: 'ok',
    data: { name: 'NONE', candidates: [], rules: [rule, nested] },
  })
  expect(await select({ ...request, paths: ['libs/private/new.ts'] }, signal())).toMatchObject({ status: 'review' })
  expect(invoke).not.toHaveBeenCalled()
})

it('при наличии совместимых векторов использует плотный рейтинг без запуска действий', async () => {
  const select = createSkillSelection(root, {
    infer: createInference({ root }).inferChecked,
    rules,
    async dense() {
      const { DenseIndex } = await import('@letar/scout')
      return {
        index: new DenseIndex(['skill:playwright-6', 'skill:e2e-test-writer'], Float32Array.of(1, 0), 1),
        vector: Float32Array.of(1),
      }
    },
  })
  expect(await select(request, signal(), false)).toMatchObject({
    status: 'ok',
    data: { method: 'dense', name: 'playwright-6' },
  })
})
