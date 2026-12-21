import { describe, expect, it } from 'vitest'

import { createTeamAccessPrototype, type TeamMember } from './policy'

const scope = { companyId: 'studio', teamId: 'print' }
const member = (userId: string, role: TeamMember['role'] = 'member'): TeamMember => ({
  ...scope,
  userId,
  name: `Коллега ${userId}`,
  role,
})

const first = member('1')
const team = [first, member('2'), member('3'), member('4'), member('5')]
const lead = member('6', 'lead')
const hr = member('7', 'hr')
const psychologist = member('8', 'psychologist')
const recipients = [lead, hr, psychologist]
const report = { workStep: 'В конце встречи запишем следующий шаг и кто за него отвечает.' }

function setup(participants = team) {
  const policy = createTeamAccessPrototype({ ...scope, members: [...participants, ...recipients] })
  const version = policy.propose('handoff', [lead.userId])!
  const read = (actor = lead) => policy.read(actor, version, 'team-meeting')
  function accept(actor: TeamMember) {
    expect(policy.preview(actor)?.version).toBe(version)
    expect(policy.optIn(actor, version)).toBe(true)
  }
  return { policy, version, read, accept }
}

describe('AT-226. Предложение для рабочей встречи', () => {
  it('требует личного просмотра точного текста, цели и адресатов до согласия каждого', () => {
    const { policy, version, accept, read } = setup()
    expect(read()).toBeNull()
    expect(policy.preview(first)).toStrictEqual({
      ...scope,
      version,
      purpose: 'team-meeting',
      recipients: [{ userId: '6', name: 'Коллега 6', role: 'lead' }],
      report,
    })
    expect(policy.optIn(lead, version)).toBe(false)
    expect(policy.optIn(member('2'), version)).toBe(false)
    expect(policy.optIn(first, 'другая версия')).toBe(false)
    team.slice(1).forEach(accept)
    expect(read()).toBeNull()
    expect(policy.optIn(first, version)).toBe(true)
    expect(read()).toStrictEqual(report)
    expect(read(first)).toBeNull()
    expect(read(hr)).toBeNull()
    expect(read(psychologist)).toBeNull()
    expect(policy.preview(lead)).toBeNull()
    expect(policy.read(lead, 'другая версия', 'team-meeting')).toBeNull()
  })

  it('отбрасывает личные поля и не доверяет изменённым извне спискам, превью и отчётам', () => {
    const person = { ...lead, notes: 'личное', triads: [90], profile: { normalized: { HUM: 42 } } }
    const members = [...team, person, hr, psychologist]
    const policy = createTeamAccessPrototype({ ...scope, members })
    const ids = [lead.userId, psychologist.userId]
    const version = policy.propose('handoff', ids)!
    members.pop()
    person.name = 'Подмена'
    ids[0] = hr.userId
    const copy = policy.preview(first)!
    copy.recipients.length = 0
    copy.report.workStep = 'Подмена'
    for (const actor of team) {
      const preview = policy.preview(actor)!
      expect(preview.recipients).toStrictEqual([
        { userId: '6', name: lead.name, role: 'lead' },
        { userId: '8', name: psychologist.name, role: 'psychologist' },
      ])
      expect(preview.report).toStrictEqual(report)
      expect(policy.optIn(actor, version)).toBe(true)
    }
    policy.read(lead, version, 'team-meeting')!.workStep = 'Подмена'
    expect(policy.read(psychologist, version, 'team-meeting')).toStrictEqual(report)
    expect(policy.read(hr, version, 'team-meeting')).toBeNull()
  })

  it('для троих возможна только заранее видимая фраза, без срезов и счётчика согласий', () => {
    const small = team.slice(0, 3)
    const { policy, version, read, accept } = setup(small)
    expect(read()).toBeNull()
    small.slice(1).forEach(accept)
    expect(read()).toBeNull()
    accept(first)
    expect(read()).toStrictEqual(report)
    expect(policy.read(lead, version, 'statistics')).toBeNull()
    expect(policy.revoke(first, version)).toBe(true)
    expect(read()).toBeNull()
  })

  it('не добирает состав команды адресатами, дублями или участниками другой компании', () => {
    const small = team.slice(0, 2)
    expect(setup(small).version).toBeNull()
    expect(() => setup([...small, member('2')])).toThrow()
    expect(() => setup([...small, { ...member('3'), companyId: 'other' }])).toThrow()
  })

  it('не выдаёт срез из пяти согласных в команде из шести и закрывает весь отчёт при отзыве', () => {
    const sixth = member('9')
    const { policy, version, read, accept } = setup([...team, sixth])
    team.forEach(accept)
    expect(read()).toBeNull()
    accept(sixth)
    expect(read()).toStrictEqual(report)
    expect(policy.revoke(sixth, version)).toBe(true)
    expect(read()).toBeNull()
    expect(policy.optIn(sixth, version)).toBe(false)
    expect(policy.preview(first)).toBeNull()
  })

  it('после отказа закрывает версию без указания причины и не переносит чужие согласия', () => {
    const { policy, version, accept, read } = setup()
    team.slice(1).forEach(accept)
    expect(policy.decline(first, version)).toBe(true)
    expect(read()).toBeNull()
    expect(policy.preview(first)).toBeNull()
    const next = policy.propose('handoff', [lead.userId])!
    expect(next).not.toBe(version)
    policy.preview(first)
    expect(policy.optIn(first, version)).toBe(false)
    expect(policy.optIn(first, next)).toBe(true)
    expect(policy.read(lead, next, 'team-meeting')).toBeNull()
  })

  it('смена текста, адресатов или экземпляра требует заново показать предложение каждому', () => {
    const { policy, version, accept, read } = setup()
    team.forEach(accept)
    const other = setup()
    expect(other.version).not.toBe(version)
    other.policy.preview(first)
    expect(other.policy.optIn(first, version)).toBe(false)
    const next = policy.propose('review', [lead.userId])!
    expect(read()).toBeNull()
    expect(policy.optIn(first, next)).toBe(false)
    expect(policy.preview(first)?.report).not.toStrictEqual(report)
    const changed = policy.propose('review', [hr.userId])!
    expect(policy.optIn(first, next)).toBe(false)
    expect(policy.optIn(first, changed)).toBe(false)
    expect(policy.read(hr, changed, 'team-meeting')).toBeNull()
  })

  it('запрещает произвольный текст и неверных адресатов', () => {
    const { policy } = setup()
    expect(policy.propose('Личная заметка', [lead.userId])).toBeNull()
    expect(policy.propose('__proto__', [lead.userId])).toBeNull()
    for (const ids of [[], ['unknown'], [first.userId], [lead.userId, lead.userId], [hr.userId, 'unknown']]) {
      expect(policy.propose('handoff', ids)).toBeNull()
    }
  })

  it('запрещает кадровые решения, выгрузку, срезы и косвенное раскрытие', () => {
    const { policy, version, accept } = setup()
    team.forEach(accept)
    for (const purpose of ['hire', 'fire', 'promote', 'export', 'slice', 'diff', 'profile', 'consultation', 'log']) {
      expect(policy.read(lead, version, purpose)).toBeNull()
    }
  })

  it('привязывает действия к учётной записи, компании, команде и текущей роли', () => {
    const { policy, version, read, accept } = setup()
    for (const change of [{ companyId: 'other' }, { teamId: 'other' }, { userId: 'unknown' }]) {
      const foreign = { ...first, ...change }
      expect(policy.preview(foreign)).toBeNull()
      expect(policy.optIn(foreign, version)).toBe(false)
      expect(policy.decline(foreign, version)).toBe(false)
      expect(policy.deleteData(foreign)).toBe(false)
    }
    expect(policy.preview({ ...lead, role: 'member' })).toBeNull()
    team.forEach(accept)
    expect(read({ ...lead, companyId: 'other' })).toBeNull()
    expect(read({ ...lead, teamId: 'other' })).toBeNull()
    expect(read({ ...lead, role: 'hr' })).toBeNull()
    expect(read()).toStrictEqual(report)
  })

  it.each([first, lead])('не восстанавливает разрешение при возвращении $role', (actor) => {
    const { policy, version, read, accept } = setup()
    team.forEach(accept)
    expect(policy.removeMember(actor.userId)).toBe(true)
    expect(read()).toBeNull()
    expect(policy.setMember(actor)).toBe(true)
    expect(read()).toBeNull()
    expect(policy.optIn(first, version)).toBe(false)
  })

  it.each([first, lead])('закрывает версию даже после возврата роли $role', (actor) => {
    const { policy, read, accept } = setup()
    team.forEach(accept)
    expect(policy.setMember({ ...actor, role: 'hr' })).toBe(true)
    expect(policy.setMember(actor)).toBe(true)
    expect(read()).toBeNull()
  })

  it('при добавлении участника аннулирует и прежний просмотр, и выдачу', () => {
    const { policy, read, accept } = setup()
    team.forEach(accept)
    expect(policy.setMember(member('9'))).toBe(true)
    expect(policy.preview(first)).toBeNull()
    expect(read()).toBeNull()
  })

  it.each([first, lead])('удаляет запись $role и закрывает версию для всех', (actor) => {
    const { policy, read, accept } = setup()
    team.forEach(accept)
    expect(policy.deleteData(actor)).toBe(true)
    expect(policy.deleteData(actor)).toBe(false)
    const replacement = policy.propose('handoff', [lead.userId])
    if (actor === lead) { expect(replacement).toBeNull() }
    else {
      expect(replacement).toBeTruthy()
      expect(policy.preview(actor)).toBeNull()
      expect(policy.read(lead, replacement!, 'team-meeting')).toBeNull()
    }
    expect(policy.setMember(actor)).toBe(true)
    expect(read()).toBeNull()
  })
})
