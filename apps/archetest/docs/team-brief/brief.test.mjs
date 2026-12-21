import assert from 'node:assert/strict'
import test from 'node:test'
import './brief.js'

const { example, buildBrief, axes, point, segments } = globalThis.teamBrief
const exampleTeam = () => Object.values(example())
const pairs = (report) => report.pairs.map((p) => p.rule)
test('без ответов видны три участника, три пары и общее действие', () => {
  const team = exampleTeam()
  assert.equal(axes.all.length, 27)
  assert.equal(axes.both.length, 6)
  for (const row of team) {
    assert.deepEqual(Object.keys(row).sort(), ['id', 'normalized', 'relevantCounts'])
    assert.equal(Object.keys(row.normalized).length, 27)
  }
  const result = buildBrief(team)
  assert.deepEqual(pairs(result), ['critique', 'plan', 'choice'])
  assert.deepEqual(result.team.map((x) => x.code), ['OBC', 'HUM', 'ANT'])
  assert.equal(result.blindSpot.code, 'KAN')
  assert.deepEqual(buildBrief(team.reverse()), result)
})

test('шкалы влияют на обе стороны пары, назначение действий не закреплено за именем', () => {
  const [a, b, c] = exampleTeam()
  const original = buildBrief([a, b, c])
  const swapped = buildBrief([{ ...b, id: a.id }, { ...a, id: b.id }, c])
  assert.deepEqual(swapped.team.map((x) => x.id), [b.id, a.id, c.id])
  assert.equal(swapped.pairs[0].first.id, original.pairs[0].second.id)
  c.normalized.MAC = 0
  assert.ok(!pairs(buildBrief([a, b, c])).includes('plan'))
  a.normalized.AVD = 0
  assert.ok(!pairs(buildBrief([a, b, c])).includes('critique'))
  b.normalized.KAN = 0
  assert.equal(buildBrief([a, b, c]).blindSpot, null)
})

test('неизмеренная шкала разрывает контур, измеренный ноль остаётся в центре', () => {
  const [a, b, c] = exampleTeam()
  a.normalized.ANT = 0
  assert.equal(point(a, 'ANT').score, 0)
  assert.equal(segments(axes.dark, a).length, 3)
  a.relevantCounts.ANT = 0
  assert.equal(point(a, 'ANT'), null)
  assert.deepEqual(segments(axes.dark, a), [['NAR', 'MAC']])
  for (const score of [null, -1, 101, NaN, Infinity, '70']) {
    a.normalized.OBC = score
    assert.equal(point(a, 'OBC'), null)
    assert.equal(buildBrief([a, b, c]).team, null)
  }
})

test('недостаточное покрытие и явный запрет снимают вывод независимо от балла', () => {
  const team = exampleTeam()
  const [a, b, c] = team
  b.relevantCounts.HUM = 3
  assert.equal(point(b, 'HUM'), null)
  assert.equal(buildBrief(team).team, null)
  a.confidence = { FAI: 'insufficient' }
  assert.ok(!pairs(buildBrief(team)).includes('plan'))
  c.relevantCounts.KAN = 0
  assert.equal(buildBrief(team).blindSpot, null)
  assert.deepEqual(
    buildBrief(team).pairs,
    buildBrief(team.map((x) => ({ ...x, meeting: 'am', answers: [0, 2] }))).pairs,
  )
})

test('отзыв убирает личные числа, рекомендации и вывод для троих', () => {
  const [a, b, c] = exampleTeam()
  const result = buildBrief([a, b])
  assert.equal(result.team, null)
  assert.deepEqual(pairs(result), ['critique'])
  assert.ok(!JSON.stringify(result).includes('"lev"'))
  assert.equal(buildBrief([c]).pairs.length, 0)
  assert.equal(buildBrief([]).blindSpot, null)
  assert.equal(buildBrief([a, b, c].map(({ id }) => ({ id }))).pairs.length, 0)
})

test('нет большинства за всех и нет выбора по имени при одинаковых профилях', () => {
  const [a, b, c] = exampleTeam()
  a.normalized.KAN = 39
  assert.equal(buildBrief([a, b, c]).blindSpot, null)
  a.normalized.DIR = 80
  a.normalized.ANT = 70
  const identical = exampleTeam().map(({ id }) => ({ ...a, id }))
  assert.equal(buildBrief(identical).team, null)
  assert.deepEqual(pairs(buildBrief(identical)), [])
})
