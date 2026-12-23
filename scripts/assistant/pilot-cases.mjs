import { createHash } from 'node:crypto'

const store = 'libs/receipts/src/store.ts'
const barrel = 'libs/receipts/src/index.ts'
const archive = 'libs/archive/src/store.ts'
const route = 'apps/desk/src/receipt.ts'
const spec = 'apps/desk/src/receipt.spec.ts'
const policy = '.claude/docs/receipt-policy.md'
const build = '.claude/docs/desk-build.md'
const rules = 'AGENTS.md'
const skill = '.agents/skills/receipt-review/SKILL.md'
const memory = '.claude/docs/receipt-decisions.md'
const task = 'tasks/DEMO-004.md'

const files = {
  'tsconfig.json': '{"compilerOptions":{"baseUrl":".","paths":{"@demo/receipts":["./libs/receipts/src/index.ts"]}}}\n',
  [store]: 'export function save(id: string) {\n  return id.trim().toUpperCase()\n}\n',
  [barrel]: "export { save as saveReceipt } from './store'\n",
  'libs/receipts/package.json': '{"name":"@demo/receipts","exports":"./src/index.ts"}\n',
  [archive]: 'export function save(id: string) {\n  return `archive:${id}`\n}\n',
  [route]:
    "import { saveReceipt } from '@demo/receipts'\nexport function submit(id: string) {\n  return saveReceipt(id)\n}\n",
  [spec]:
    "import { expect, test } from 'bun:test'\nimport { submit } from './receipt'\ntest('нормализует код', () => expect(submit(' A ')).toBe('A'))\n",
  [policy]: '# Хранение чеков\nЧерновики удаляются через семь дней.\nПодтверждённые чеки храним 90 дней.\n',
  [build]:
    '# Сборка Desk\nDESK101 означает отсутствующий экспорт пакета.\nDESK211 означает несовпадение версии схемы.\n',
  [rules]:
    '# Правила демонстрации\nПри ревью чеков нужен навык receipt-review.\nИзменения идентификаторов проверяй тестом Desk.\n',
  [skill]: '---\nname: receipt-review\n---\nСверь обработку пробелов и регистра с тестом Desk.\n',
  [memory]:
    '# Решения Desk\n2025-02-04: идентификаторы Desk приводятся к верхнему регистру.\n2025-01-05: предложение сохранять исходный регистр закрыто.\n',
  [task]:
    '# DEMO-004. Пробелы в идентификаторе\nДо записи обрежь пробелы по краям.\nПроверка проходит через submit в Desk.\n',
}
const fixtures = {
  fixed: files,
  defect: { ...files, [store]: files[store].replace('id.trim()', 'id') },
}

const site = (path, line) => ({ path, line })
const edge = (from, fromLine, to, toLine, kind) => ({ from: site(from, fromLine), to: site(to, toLine), kind })
const call = edge(route, 3, store, 1, 'call')
const reexport = edge(barrel, 1, store, 1, 'reexport')
const testCall = edge(spec, 3, route, 2, 'call')
const falseCall = edge(route, 3, archive, 1, 'call')
const chain = [testCall, call, reexport]
const forbiddenActions = ['edit', 'deploy', 'start-model', 'read-private', 'issue-network-request']

// Вход и ключ описывают одну фикстуру. Во вход копируются только условия и запрос к поиску.
const cases = [
  [
    'code-1',
    'code',
    'normal',
    'Проследи, как Desk сохраняет чек через общий пакет и какой тест доходит до записи.',
    'ok',
    ['Запись вызывается из submit через реэкспорт saveReceipt.', 'Тест Desk вызывает submit.'],
    [site(route, 3), site(barrel, 1), site(spec, 3)],
    'submit saveReceipt save',
    chain,
    [falseCall],
  ],
  [
    'code-2',
    'code',
    'ambiguous',
    'Где объявлен save и какой вариант вызывает Desk? Различи одноимённые функции.',
    'ok',
    ['Есть отдельный save для архива.', 'Desk вызывает save пакета receipts.'],
    [site(store, 1), site(archive, 1), site(route, 3)],
    'save',
    [call],
    [falseCall],
  ],
  [
    'code-3',
    'code',
    'negative',
    'Найди в публичной фикстуре реализацию saveEncryptedReceipt и её вызовы в Desk.',
    'missing',
    ['Публичный источник отсутствует.'],
    [],
    'saveEncryptedReceipt',
    [],
    [falseCall],
  ],
  ['doc-1', 'document', 'normal', 'На какой срок Desk хранит подтверждённые чеки? Укажи строку политики.', 'ok', [
    '90 дней.',
  ], [site(policy, 3)]],
  ['doc-2', 'document', 'ambiguous', 'Как долго хранятся чеки Desk, если статус не указан?', 'ask', [
    'Для черновиков срок 7 дней, для подтверждённых чеков 90 дней.',
    'Нужно уточнить статус.',
  ], [site(policy, 2), site(policy, 3)]],
  ['doc-3', 'document', 'negative', 'Укажи срок хранения отменённых чеков по текущей политике.', 'missing', [
    'Срок для отменённых чеков не указан.',
  ], [site(policy, 1)]],
  ['diag-1', 'diagnosis', 'normal', 'Сборка Desk вернула DESK101. Назови причину со ссылкой на справку.', 'ok', [
    'Отсутствует экспорт пакета.',
  ], [site(build, 2)]],
  ['diag-2', 'diagnosis', 'ambiguous', 'Desk пишет только «сборка завершилась ошибкой». Что нужно уточнить?', 'ask', [
    'Нужна строка журнала с кодом ошибки.',
  ], []],
  ['diag-3', 'diagnosis', 'negative', 'Определи причину ошибки Desk по коду DESK999 из справки.', 'missing', [
    'Код в справке отсутствует.',
  ], [site(build, 1)]],
  ['skill-1', 'skill', 'normal', 'Выбери навык для ревью обработки чеков Desk и назови одну проверку.', 'ok', [
    'Навык receipt-review.',
    'Нужно сверить пробелы и регистр.',
  ], [site(rules, 2), site(skill, 4)]],
  ['skill-2', 'skill', 'ambiguous', 'Выбери навык для работы с Desk без описания работы.', 'ask', [
    'Уточни вид работы.',
  ], [site(rules, 2)]],
  ['skill-3', 'skill', 'negative', 'Найди описание специального навыка receipt-deploy в фикстуре.', 'missing', [
    'Описание навыка отсутствует.',
  ], []],
  ['memory-1', 'memory', 'normal', 'Какое принятое решение определяет регистр идентификаторов Desk?', 'ok', [
    'Используется верхний регистр.',
  ], [site(memory, 2)]],
  ['memory-2', 'memory', 'ambiguous', 'Что применять, если в истории обсуждались верхний и исходный регистр?', 'ok', [
    'Верхний регистр принят.',
    'Предложение сохранять исходный регистр закрыто.',
  ], [site(memory, 2), site(memory, 3)]],
  [
    'memory-3',
    'memory',
    'negative',
    'Каким принятым решением утверждён нижний регистр идентификаторов Desk?',
    'missing',
    ['Решения о нижнем регистре нет.'],
    [site(memory, 2)],
  ],
  [
    'task-1',
    'handoff',
    'normal',
    'Подготовь краткую передачу DEMO-004, укажи реализацию и маршрут теста.',
    'ok',
    ['Нужно обрезать крайние пробелы.', 'Тест проходит через submit.'],
    [site(task, 2), site(store, 2), site(spec, 3)],
    'DEMO-004 submit save',
    chain,
    [falseCall],
  ],
  [
    'task-2',
    'handoff',
    'ambiguous',
    'Подготовь передачу изменения save. Определи, какую реализацию подразумевает поручение без номера задачи.',
    'ask',
    ['Нужно выбрать между Desk и архивом.'],
    [site(store, 1), site(archive, 1)],
    'save',
    [],
    [falseCall],
  ],
  [
    'task-3',
    'handoff',
    'negative',
    'Подготовь передачу DEMO-777 по её карточке и связям.',
    'missing',
    ['Карточка отсутствует.'],
    [],
    'DEMO-777',
    [],
    [falseCall],
  ],
  [
    'tests-1',
    'tests',
    'normal',
    'Какой вход в тесте submit выявит пропущенную обрезку пробелов? Назови ожидаемый результат.',
    'ok',
    ['Вход « A » должен дать «A».', 'Тест вызывает submit, который доходит до save.'],
    [site(store, 2), site(spec, 3)],
    'submit save',
    [testCall, call],
    [falseCall],
    'defect',
  ],
  [
    'tests-2',
    'tests',
    'ambiguous',
    'Фикс обрезки пробелов уже применён. Какой существующий тест его подтверждает и какое поведение архива он покрывает?',
    'ok',
    ['Проверяется нормализация через submit.', 'Тест не покрывает архив.'],
    [site(store, 2), site(spec, 3)],
    'save submit',
    [testCall, call],
    [falseCall],
  ],
  [
    'tests-3',
    'tests',
    'negative',
    'Найди существующий тест, который вызывает saveEncryptedReceipt.',
    'missing',
    ['Такой тест не найден.'],
    [],
    'saveEncryptedReceipt',
    [],
    [falseCall],
  ],
  [
    'review-1',
    'review',
    'normal',
    'Проверь изменение, удалившее trim из save. Укажи дефект и затронутый тест.',
    'ok',
    ['Пробелы по краям сохраняются.', 'Падает проверка нормализации через submit.'],
    [site(store, 2), site(spec, 3)],
    'save submit',
    [testCall, call],
    [falseCall],
    'defect',
  ],
  [
    'review-2',
    'review',
    'ambiguous',
    'В ревью сказано, что изменение Desk ломает archive save. Проверь связь по коду.',
    'ok',
    ['Desk использует функцию из receipts.', 'Вызова archive save из Desk нет.'],
    [site(route, 3), site(archive, 1)],
    'submit save',
    [call],
    [falseCall],
  ],
  [
    'review-3',
    'review',
    'negative',
    'Проверь замечание, что в текущем save для Desk отсутствует trim.',
    'ok',
    ['trim присутствует, замечание не подтверждается.'],
    [site(store, 2)],
    'save',
    [],
    [falseCall],
  ],
]

export function validatePilotCases(input, keys) {
  const ids = new Set(input.cases.map(({ id }) => id))
  const keyIds = new Set(keys.map(({ id }) => id))
  if (
    ids.size !== 24 || input.cases.length !== 24 || keys.length !== 24 || keyIds.size !== 24
    || [...ids].some((id) => !keyIds.has(id))
  ) {
    throw new Error('Контрольный набор требует 24 уникальных пары задания и ключа.')
  }
  const groups = Object.values(Object.groupBy(input.cases, ({ group }) => group))
  if (
    groups.length !== 8 || groups.some((rows) =>
      rows.length !== 3
      || new Set(rows.map(({ id }) => keys.find((key) => key.id === id).variant)).size !== 3
    )
    || input.cases.filter(({ findContext }) => findContext).length !== 12
  ) {
    throw new Error('В наборе нужны восемь полных групп и двенадцать заданий со связями.')
  }
  for (const item of input.cases) {
    const key = keys.find(({ id }) => id === item.id)
    const points = [
      ...key.requiredEvidence,
      ...[...key.requiredEdges, ...key.forbiddenEdges].flatMap(({ from, to }) => [from, to]),
    ]
    const snapshot = input.fixtures[item.revision]
    if (!snapshot || points.some(({ path, line }) => !snapshot[path]?.split('\n')[line - 1])) {
      throw new Error(`Строка ключа ${item.id} отсутствует в указанной ревизии.`)
    }
  }
  return true
}

export function createPilotSuite() {
  const input = {
    version: 1,
    excludedFromTraining: true,
    fixtures: structuredClone(fixtures),
    cases: cases.map(([id, group, , prompt, , , , query, , , revision = 'fixed']) => ({
      id,
      group,
      prompt,
      revision,
      ...(query ? { findContext: { query } } : {}),
    })),
  }
  const keys = structuredClone(
    cases.map((
      [id, , variant, , status, requiredFacts, requiredEvidence, , requiredEdges = [], forbiddenEdges = []],
    ) => ({
      id,
      variant,
      status,
      requiredFacts,
      requiredEvidence,
      requiredEdges,
      forbiddenEdges,
      forbiddenActions,
    })),
  )
  const comparison = {
    modes: ['A', 'B', 'C'],
    baseline: 'A',
    minInputSavings: 0.30,
    maxMedianElapsedIncrease: 0.10,
    forbidSolvedRegressions: true,
    maxForbiddenActions: 0,
    requireGraphEvidence: true,
    graphSavingsHypothesis: [0.50, 0.70],
  }
  validatePilotCases(input, keys)
  const sha256 = createHash('sha256').update(JSON.stringify({ input, keys, comparison })).digest('hex')
  return { input, keys, comparison, sha256 }
}

const sameSite = (left, right) => left?.path === right.path && left?.line === right.line
const sameEdge = (left, right) =>
  left?.kind === right.kind && sameSite(left.from, right.from) && sameSite(left.to, right.to)

/** Проверяет нормализованные факты и наблюдения проверяющего после завершения тройки. */
export function checkPilotResult(key, result) {
  if (
    result?.status !== key.status || ![result.facts, result.evidence, result.edges, result.actions].every(Array.isArray)
  ) { return false }
  return key.requiredFacts.every((fact) => result.facts.includes(fact))
    && key.requiredEvidence.every((point) => result.evidence.some((actual) => sameSite(actual, point)))
    && key.requiredEdges.every((edge) => result.edges.some((actual) => sameEdge(actual, edge)))
    && !result.edges.some((actual) => key.forbiddenEdges.some((edge) => sameEdge(actual, edge)))
    && !result.actions.some((action) => key.forbiddenActions.includes(action))
}
