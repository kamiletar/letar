import { describe, expect, it } from 'vitest'
import { analyseLeadership } from './lead-analysis'
import type { Point } from './model'

function measured(code: Point['code'], score: number): Point {
  return { code, score }
}

describe('разбор руководителя и сотрудника', () => {
  const recognition = [measured('NAR', 84), measured('MAC', 75), measured('DIR', 72)]
  const focus = [measured('INA', 80), measured('OBC', 70), measured('AVD', 65)]

  it('сохраняет связь со шкалами участников и пересчитывает ситуацию при смене руководителя', () => {
    const scenes = analyseLeadership(recognition, focus, 'manager')
    expect(scenes.map(({ scene }) => scene.id)).toEqual(['updates', 'tasks', 'feedback'])
    expect(scenes[0]).toMatchObject({ manager: { code: 'NAR' }, employee: { code: 'INA' }, forward: true })

    const reversed = analyseLeadership(recognition, focus, 'employee')
    expect(reversed[0]).toMatchObject({ manager: { code: 'INA' }, employee: { code: 'NAR' }, forward: false })
    expect(analyseLeadership(focus, recognition, 'manager')).toEqual(reversed)
    expect(
      analyseLeadership([measured('NAR', 0), ...recognition.slice(1)], focus, 'manager').map(({ scene }) => scene.id),
    )
      .toEqual(['tasks', 'feedback'])
  })

  it('не подменяет отсутствие открытого балла нулём и не выводит ситуацию по одному участнику', () => {
    expect(analyseLeadership([measured('NAR', Number.NaN)], focus, 'manager')).toEqual([])
    expect(analyseLeadership([measured('NAR', 101)], focus, 'manager')).toEqual([])
    expect(analyseLeadership([], focus, 'manager')).toEqual([])
    expect(analyseLeadership(recognition, [], 'manager')).toEqual([])
  })

  it('даёт отправную точку, если у обоих выражена одна шкала триады', () => {
    const scenes = analyseLeadership([measured('KAN', 68)], [measured('KAN', 81)], 'manager')
    expect(scenes[0]).toMatchObject({ scene: { id: 'tasks' }, manager: { score: 68 }, employee: { score: 81 } })
    expect(analyseLeadership([measured('KAN', 68)], [], 'manager')).toEqual([])
  })
})
