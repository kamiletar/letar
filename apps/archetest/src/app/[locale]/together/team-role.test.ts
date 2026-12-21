import { describe, expect, it } from 'vitest'
import { analyse } from './interactions'
import { analyseLeadership } from './lead-analysis'
import type { Point } from './model'
import type { TeamMember } from './team-analysis'
import { type ScenarioRole, teamRole } from './team-role'

function member(id: string, scores: Partial<Record<Point['code'], number>>): TeamMember {
  return {
    id,
    name: id.toUpperCase(),
    scores: Object.entries(scores).map(([code, score]) => ({ code: code as Point['code'], score })),
  }
}

const self = member('a', { AVD: 83, OBC: 78, NAR: 72 })
const before = member('b', { DIR: 86 })
const after = member('c', { INA: 85 })
const roles: ScenarioRole[] = ['partner', 'mentor', 'manager']

describe('Примерка рабочей роли по готовым профилям', () => {
  it('использует рабочий сюжет пары для напарника', () => {
    const insight = analyse(self.scores, before.scores, 'work', 'ru')[0]
    expect(teamRole(self, before, 'partner', 'ru')).toEqual({
      title: insight.title,
      plus: insight.plus,
      risk: insight.risk,
      mine: insight.mine,
      peer: insight.theirs,
      selfPoint: insight.left,
      peerPoint: insight.right,
    })
  })

  it('ограничивает совет для напарника двумя шкалами, показанными как его основание', () => {
    const extended = member('a', { AVD: 83, ALX: 90 })
    expect(analyse(extended.scores, before.scores, 'work', 'ru')[0].extraLeft).toEqual({ code: 'ALX', score: 90 })
    expect(teamRole(extended, before, 'partner', 'ru')).toEqual(teamRole(self, before, 'partner', 'ru'))
  })

  it('показывает действия сотрудника и выбранного руководителя на своих местах', () => {
    const situation = analyseLeadership(self.scores, before.scores, 'employee')[0]
    expect(teamRole(self, before, 'manager', 'en')).toMatchObject({
      title: situation.scene.title[1],
      plus: situation.scene.forward.employee.plus[1],
      risk: situation.scene.forward.employee.risk[1],
      mine: situation.scene.forward.employee.step[1],
      peer: situation.scene.forward.manager.step[1],
      selfPoint: { code: 'AVD', score: 83 },
      peerPoint: { code: 'DIR', score: 86 },
    })
    expect(teamRole(before, self, 'manager', 'en')).toMatchObject({
      mine: situation.scene.reverse?.employee.step[1],
      peer: situation.scene.reverse?.manager.step[1],
      selfPoint: { code: 'DIR', score: 86 },
      peerPoint: { code: 'AVD', score: 83 },
    })
  })

  it('предлагает для наставника действия по освоению навыка на двух языках', () => {
    const ru = teamRole(self, before, 'mentor', 'ru')
    const en = teamRole(self, before, 'mentor', 'en')
    expect(ru).toMatchObject({
      title: expect.stringMatching(/разбор|учиться/iu),
      mine: expect.stringMatching(/попробу|повтори/iu),
      peer: expect.stringMatching(/объясните|покажите/iu),
      selfPoint: { code: 'AVD', score: 83 },
      peerPoint: { code: 'DIR', score: 86 },
    })
    expect(en).toMatchObject({
      title: expect.stringMatching(/learn|feedback/i),
      mine: expect.stringMatching(/try|practi[cs]e/i),
      peer: expect.stringMatching(/explain|show/i),
      selfPoint: ru?.selfPoint,
      peerPoint: ru?.peerPoint,
    })
    expect(ru?.mine).not.toBe(teamRole(self, before, 'manager', 'ru')?.mine)
    expect(ru?.peer).not.toBe(teamRole(self, before, 'partner', 'ru')?.peer)
  })

  it.each(roles)('пересчитывает сюжет и основания при смене коллеги в роли %s', (role) => {
    const original = teamRole(self, before, role, 'ru')
    const replacement = teamRole(self, after, role, 'ru')

    expect(original).toMatchObject({ selfPoint: { code: 'AVD' }, peerPoint: { code: 'DIR' } })
    expect(replacement).toMatchObject({
      selfPoint: { code: role === 'manager' ? 'NAR' : 'OBC' },
      peerPoint: { code: 'INA' },
    })
    expect(replacement?.title).not.toBe(original?.title)
    expect(teamRole(self, { ...before, scores: after.scores }, role, 'ru')).toEqual(replacement)
  })

  it.each(roles)('для роли %s требует данные обоих и исключает недопустимые баллы', (role) => {
    expect(teamRole(self, member('c', {}), role, 'ru')).toBeNull()
    expect(teamRole(member('c', {}), before, role, 'ru')).toBeNull()
    for (const score of [NaN, Infinity, -1, 101]) {
      expect(teamRole(self, member('c', { DIR: score }), role, 'ru')).toBeNull()
    }
  })

  it('различает измеренный ноль, недопустимые баллы и отсутствующую шкалу', () => {
    const measured = member('a', { OBC: 80 })
    for (const role of ['partner', 'mentor'] as const) {
      expect(teamRole(measured, member('b', { OBC: 0, MAC: 101 }), role, 'ru')).toMatchObject({
        selfPoint: { code: 'OBC', score: 80 },
        peerPoint: { code: 'OBC', score: 0 },
      })
      expect(teamRole(measured, member('b', { MAC: 101 }), role, 'ru')).toBeNull()
    }
    expect(teamRole(measured, member('b', { MAC: 0 }), 'manager', 'ru')).toBeNull()
  })
})
