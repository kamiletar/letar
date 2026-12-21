// Запуск через Bun позволяет загрузить те же TS-модули, что и в приложении.
import assert from 'node:assert/strict'
import { getScaleDisplayCode, getScaleName } from '../../src/app/[locale]/_data/personality-types'
import { rulesFor } from '../../src/app/[locale]/together/interaction-rules'
import { analyse } from '../../src/app/[locale]/together/interactions'
import { axes, coordinates, segments } from '../../src/app/[locale]/together/overlay'
import { snapshot } from '../../src/app/[locale]/together/snapshot'
import './brief.js'
import './stories.js'
import './catalog.js'
import { catalog } from './catalog.mjs'

const data = globalThis.teamBrief
const { stories } = globalThis.teamCopy
const { names } = globalThis.teamCatalog
assert.deepEqual(globalThis.teamCatalog, catalog())
const sample = Object.values(data.example())
for (const mode of ['all', 'both', 'light', 'dark']) {
  const list = axes(mode)
  assert.deepEqual(data.axes[mode], list)
  const triad = mode !== 'all'
  for (const code of list) {
    assert.equal(getScaleDisplayCode(code, { triadAlias: triad }), triad && code === 'ANT' ? 'PSY' : code)
    for (const ru of [true, false]) {
      const opts = triad ? { audience: 'construct', triadAlias: true } : { audience: 'user' }
      assert.equal(names[code][(triad ? 2 : 0) + (ru ? 0 : 1)], getScaleName(code, opts, ru))
    }
    for (const v of [0, 37.5, 100]) {
      const a = data.coordinates(code, triad, v)
      const b = coordinates(code, list, triad, v)
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-6, code)
    }
  }
  for (const member of sample) {
    for (const count of [0, 3, 4, 5, 15, 30]) {
      const p = { ...member, relevantCounts: { ...member.relevantCounts, ANT: count } }
      const measured = snapshot(p).scores
      for (const code of list) {
        assert.equal(
          data.point(p, code)?.score,
          measured.find((m) => m.code === code)?.score,
        )
      }
      assert.deepEqual(data.segments(list, p), segments(list, measured))
    }
  }
}
for (const [key, a, b] of data.rules) {
  assert.ok(stories[key])
  assert.ok(rulesFor('work').some((r) => r.axes.includes(a) && r.axes.includes(b)))
}
for (const { first, second } of data.buildBrief(sample).pairs) {
  const points = (p) => snapshot(sample.find((m) => m.id === p.id)).scores
  const outcomes = analyse(points(first), points(second), 'work', 'ru')
  assert.ok(outcomes.some((s) => s.left.code === first.code && s.right.code === second.code))
}
process.stdout.write('Все оси, подписи, координаты, разрывы, покрытие и сочетания совпали с действующим сравнением.\n')
