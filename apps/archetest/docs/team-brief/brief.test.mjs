import assert from 'node:assert/strict'
import test from 'node:test'
import './brief.js'

const { buildBrief, example, choices } = globalThis.teamBrief

test('Два утренних созвона не отменяют тихое утро третьего участника', () => {
  const team = example()
  const brief = buildBrief(team)
  assert.equal(brief.meeting.status, 'conflict')
  assert.equal(brief.meeting.overlap, true)
  assert.equal(brief.meeting.commentsBy, '15')
  delete team.lev.meeting
  assert.equal(buildBrief(team).meeting.status, 'conflict')
  assert.equal(buildBrief(team).meeting.incomplete, true)
  team.lev.meeting = 'am'
  assert.equal(buildBrief(team).meeting.status, 'conflict')
  team.lev.focus = 'late'
  assert.equal(buildBrief(team).meeting.status, 'match')
  delete team.lev.focus
  assert.equal(buildBrief(team).meeting.status, 'missing')
})

test('Для каждого правила нужны явные ответы троих. Отзыв снимает совпадение', () => {
  for (const [topic, [first, second]] of Object.entries(choices)) {
    const shared = { shared: true, focus: 'late', meeting: 'am', [topic]: first }
    const team = { ira: shared, lev: shared, mia: { ...shared } }
    assert.equal(buildBrief(team)[topic].status, 'match', topic)
    team.mia[topic] = second
    assert.equal(buildBrief(team)[topic].status, 'conflict', topic)
    delete team.mia[topic]
    assert.equal(buildBrief(team)[topic].status, 'missing', topic)
    team.mia = {}
    assert.equal(buildBrief(team)[topic].status, 'missing', topic)
    delete team.mia
    assert.equal(buildBrief(team)[topic].status, 'missing', topic)
  }
})

test('Нет общего формата или срока для комментариев — не придумываем их', () => {
  const team = example()
  delete team.ira.reply
  assert.equal(buildBrief(team).meeting.commentsBy, undefined)
  team.ira.reply = '17'
  assert.equal(buildBrief(team).meeting.commentsBy, undefined)
  team.ira.reply = '15'
  team.mia.feedback = 'private'
  assert.equal(buildBrief(team).meeting.commentsBy, undefined)
  assert.equal(buildBrief(team).urgent.status, 'match')
  delete team.lev.urgent
  assert.equal(buildBrief(team).urgent.status, 'missing')
})

test('Порядок, лишние участники и сведения вне открытых вариантов не влияют на результат', () => {
  const team = example()
  const baseline = buildBrief(team)
  const reordered = Object.fromEntries(Object.entries(team).reverse())
  Object.defineProperty(reordered.ira, 'profile', { get: () => assert.fail('Личный профиль прочитан') })
  Object.assign(reordered.lev, { chat: 'secret', score: 92, reason: 'secret' })
  reordered.extra = { shared: true, focus: 'am', reply: '17' }
  assert.deepEqual(buildBrief(reordered), baseline)
  assert.deepEqual(buildBrief({ ira: team.lev, mia: team.ira, lev: team.mia }), baseline)
  assert.doesNotMatch(JSON.stringify(baseline), /ira|mia|lev|secret/)
  const empty = buildBrief({})
  assert.deepEqual(
    buildBrief({ ira: { shared: true, reply: 'secret', feedback: ['doc'], focus: 'constructor' } }),
    empty,
  )
  assert.deepEqual(buildBrief({ mia: Object.assign(Object.create({ meeting: 'am' }), { shared: true }) }), empty)
  assert.deepEqual(buildBrief({ lev: { private: team.lev } }), empty)
  assert.ok(Object.values(empty).every((row) => row.status === 'missing' && row.values.length === 0))
})

test('Даже допустимые варианты без явного открытия не влияют на состав и выводы', () => {
  const team = example()
  const empty = buildBrief({})
  for (const shared of [false, undefined, 'yes', 1]) {
    assert.deepEqual(buildBrief({ ira: { ...team.ira, shared } }), empty)
    assert.deepEqual(
      buildBrief({ ...team, lev: { ...team.lev, shared } }),
      buildBrief({ ira: team.ira, mia: team.mia }),
    )
  }
  assert.deepEqual(buildBrief({ ira: Object.assign(Object.create({ shared: true }), { reply: '15' }) }), empty)
})

test('Отказ, отзыв и отсутствие выбора неразличимы в памятке', () => {
  const team = example()
  const before = buildBrief(team)
  delete team.lev
  const after = buildBrief(team)
  assert.notDeepEqual(before, after)
  assert.deepEqual(after, buildBrief({ ...team, lev: {} }))
  assert.deepEqual(after, buildBrief({ ...team, lev: { declined: true } }))
  assert.equal(after.meeting.status, 'missing')
  assert.deepEqual(after.meeting.values, ['am'])
  assert.equal(after.meeting.overlap, false)
  assert.equal(after.meeting.commentsBy, undefined)
})
