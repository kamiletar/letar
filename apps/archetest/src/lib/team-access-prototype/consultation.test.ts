import { describe, expect, it } from 'vitest'

import { createConsultationPrototype } from './consultation'
import { createTeamAccessPrototype, type TeamMember } from './policy'

const scope = { companyId: 'studio', teamId: 'print' }
const member = (userId: string, role: TeamMember['role'] = 'member'): TeamMember => ({
  ...scope,
  userId,
  name: `Коллега ${userId}`,
  role,
})

const employee = member('1')
const team = [employee, member('2'), member('3')]
const specialist = member('4', 'psychologist')
const other = member('5', 'psychologist')
const hr = member('6', 'hr')
const lead = member('7', 'lead')
const members = [...team, specialist, other, hr, lead]
const material = {
  employee: { userId: employee.userId, name: employee.name },
  episode: 'В комментарии к макету предложили изменить заголовок. Мне неясно, обязательна ли правка.',
}

function setup() {
  const directory = createConsultationPrototype(members)
  const owner = directory.session(employee.userId)
  const psychologist = directory.session(specialist.userId)
  const draft = owner.preview(specialist.userId, 'feedback')!
  return { directory, owner, psychologist, draft, version: draft.version }
}

describe('AT-230. Подготовка к личной консультации', () => {
  it('до согласия скрывает даже факт подготовки, после него выдаёт ровно просмотренный материал', () => {
    const person = { ...employee, notes: 'Личная запись', profile: { normalized: { HUM: 77 } }, triads: [50] }
    const directory = createConsultationPrototype([person, specialist])
    const owner = directory.session(employee.userId)
    const psychologist = directory.session(specialist.userId)
    const preview = owner.preview(specialist.userId, 'feedback')!
    const { version } = preview
    expect(preview).toStrictEqual({
      ...scope,
      version,
      purpose: 'consultation',
      recipient: { userId: specialist.userId, name: specialist.name, role: 'psychologist' },
      material,
    })
    expect(psychologist.read(version, 'consultation')).toBeNull()
    expect(psychologist.revoke(version)).toBe(false)
    expect(psychologist.optIn(version)).toBe(false)
    person.name = 'Подмена'
    preview.material.episode = 'Подмена'
    preview.material.employee.name = 'Подмена'
    preview.recipient.userId = hr.userId
    expect(owner.optIn(version)).toBe(true)
    expect(psychologist.read(version, 'consultation')).toStrictEqual(material)
    expect(owner.read(version, 'consultation')).toBeNull()
    for (const purpose of ['profile', 'notes', 'scores', 'triads', 'export', 'log', 'team-meeting']) {
      expect(psychologist.read(version, purpose)).toBeNull()
    }
  })

  it('не даёт назначить постороннего, внести свободный текст или открыть карточку другой компании', () => {
    const foreign = { ...member('8', 'psychologist'), companyId: 'other' }
    const outside = { ...member('9', 'psychologist'), teamId: 'other' }
    const directory = createConsultationPrototype([...members, foreign, outside])
    const owner = directory.session(employee.userId)
    for (const id of [employee.userId, hr.userId, lead.userId, foreign.userId, outside.userId, 'unknown']) {
      expect(owner.preview(id, 'feedback')).toBeNull()
    }
    expect(owner.preview(specialist.userId, 'Личная запись')).toBeNull()
    expect(() => createConsultationPrototype([...members, { ...hr, role: 'psychologist' }])).toThrow()
  })

  it('при смене эпизода и адресата требует нового согласия на каждый вариант', () => {
    const { owner, directory, psychologist, version } = setup()
    expect(owner.optIn(version)).toBe(true)
    const changed = owner.preview(specialist.userId, 'pause')!
    expect(changed.material.episode).not.toBe(material.episode)
    expect(owner.optIn(version)).toBe(false)
    expect(psychologist.read(version, 'consultation')).toBeNull()
    expect(psychologist.read(changed.version, 'consultation')).toBeNull()
    const next = owner.preview(other.userId, 'pause')!
    expect(owner.optIn(changed.version)).toBe(false)
    expect(owner.optIn(next.version)).toBe(true)
    expect(psychologist.read(next.version, 'consultation')).toBeNull()
    expect(directory.session(other.userId).read(next.version, 'consultation')).toStrictEqual(next.material)
  })

  it.each([employee, specialist])('отзыв стороны $userId закрывает даже известную ссылку навсегда', (actor) => {
    const { owner, directory, psychologist, version } = setup()
    owner.optIn(version)
    expect(directory.session(actor.userId).revoke(version)).toBe(true)
    expect(owner.optIn(version)).toBe(false)
    expect(psychologist.read(version, 'consultation')).toBeNull()
    expect(owner.preview(specialist.userId, 'feedback')?.version).not.toBe(version)
  })

  it.each([employee, specialist])(
    'смена членства $userId гасит старые версии и сессии даже после возврата',
    (actor) => {
      for (const change of [{ role: 'hr' as const }, { companyId: 'other' }, { teamId: 'other' }, null]) {
        const { owner, directory, psychologist, version } = setup()
        owner.optIn(version)
        if (change) {
          directory.setMember({ ...actor, ...change })
        } else {
          directory.removeMember(actor.userId)
        }
        expect(directory.session(actor.userId).read(version, 'consultation')).toBeNull()
        directory.setMember(actor)
        expect(directory.session(specialist.userId).read(version, 'consultation')).toBeNull()
        expect(owner.optIn(version)).toBe(false)
        const fresh = directory.session(employee.userId)
        const renewed = fresh.preview(specialist.userId, 'feedback')!
        expect(fresh.optIn(renewed.version)).toBe(true)
        if (actor === specialist) {
          expect(psychologist.read(renewed.version, 'consultation')).toBeNull()
        } else {
          expect(owner.revoke(renewed.version)).toBe(false)
        }
      }
    },
  )

  it.each([hr, lead, other, member('2')])('для постороннего $role отказ, отсутствие и выдача неразличимы', (actor) => {
    const { owner, directory, version } = setup()
    const viewer = directory.session(actor.userId)
    function checkHidden(id: string) {
      for (const purpose of ['consultation', 'metadata', 'aggregate', 'log', 'link', 'export', 'status']) {
        expect(viewer.read.call(specialist, id, purpose)).toBeNull()
      }
      expect(viewer.optIn.call(employee, id)).toBe(false)
      expect(viewer.revoke.call(employee, id)).toBe(false)
    }
    checkHidden('unknown')
    checkHidden(version)
    expect(owner.revoke(version)).toBe(true)
    checkHidden(version)
    const next = owner.preview(specialist.userId, 'feedback')!
    expect(owner.optIn(next.version)).toBe(true)
    checkHidden(next.version)
  })

  it('в группе из троих ничего не меняется при личном обращении, чтении и отзыве в обе стороны', () => {
    const group = createTeamAccessPrototype({ ...scope, members })
    const recipients = [hr, lead, specialist]
    const shared = group.propose('handoff', recipients.map((actor) => actor.userId))!
    const observe = () => recipients.map((actor) => group.read(actor, shared, 'team-meeting'))
    for (const actor of team) {
      group.preview(actor)
      expect(group.optIn(actor, shared)).toBe(true)
    }
    const baseline = observe()
    expect(baseline).toStrictEqual(recipients.map(() => ({
      workStep: 'В конце встречи запишем следующий шаг и кто за него отвечает.',
    })))
    const { owner, psychologist, version } = setup()
    expect(observe()).toStrictEqual(baseline)
    expect(psychologist.read(version, 'consultation')).toBeNull()
    expect(owner.optIn(shared)).toBe(false)
    expect(owner.optIn(version)).toBe(true)
    expect(psychologist.read(version, 'consultation')).toStrictEqual(material)
    expect(group.read(hr, version, 'team-meeting')).toBeNull()
    expect(observe()).toStrictEqual(baseline)
    expect(psychologist.revoke(version)).toBe(true)
    expect(observe()).toStrictEqual(baseline)
    const next = owner.preview(specialist.userId, 'pause')!
    expect(owner.optIn(next.version)).toBe(true)
    expect(group.revoke(employee, shared)).toBe(true)
    expect(observe()).toStrictEqual([null, null, null])
    expect(psychologist.read(next.version, 'consultation')).toStrictEqual(next.material)
  })
})
