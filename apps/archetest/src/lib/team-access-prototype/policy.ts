type Scope = { companyId: string; teamId: string }
type Actor = Scope & { userId: string; role: 'member' | 'lead' | 'hr' | 'psychologist' }
export type TeamMember = Actor & { name: string }
type Identity = Pick<TeamMember, 'userId' | 'name' | 'role'>

const steps = new Map([
  ['handoff', 'В конце встречи запишем следующий шаг и кто за него отвечает.'],
  ['review', 'На следующей встрече проверим, что получилось и что стоит изменить.'],
])

type Proposal = {
  version: string
  workStep: string
  recipients: Identity[]
  participants: Set<string>
  previews: Set<string>
  approvals: Set<string>
}

/**
 * AT-226. Изолированная модель одной команды для синтетических данных.
 * Доверенные входы симуляции — полный состав, события членства, предложение и личность из сессии.
 * Нельзя передавать управление составом или выбор действующего лица клиенту.
 */
export function createTeamAccessPrototype({ companyId, teamId, members }: Scope & { members: readonly TeamMember[] }) {
  const roster = new Map<string, Identity>()
  let current: Proposal | null = null

  function inScope(actor: Actor) {
    return actor.companyId === companyId && actor.teamId === teamId
  }

  function isCurrent(actor: Actor) {
    const identity = roster.get(actor.userId)
    return inScope(actor) && !!identity && identity.role === actor.role
  }

  // Любая замена состава гасит версию целиком, даже если роль или состав позднее восстановят.
  function setMember(member: TeamMember) {
    const { userId, name, role } = member
    if (
      !inScope(member) || !userId.trim() || !name.trim() || !['member', 'lead', 'hr', 'psychologist'].includes(role)
    ) {
      return false
    }
    current = null
    roster.set(userId, { userId, name, role })
    return true
  }

  function removeMember(userId: string) {
    if (!roster.delete(userId)) {
      return false
    }
    current = null
    return true
  }

  if (!companyId.trim() || !teamId.trim()) {
    throw new Error('Нужно указать компанию и команду')
  }
  for (const member of members) {
    if (roster.has(member.userId) || !setMember(member)) {
      throw new Error('Неверный состав команды')
    }
  }

  function propose(stepId: string, recipientIds: readonly string[]) {
    const workStep = steps.get(stepId)
    if (!workStep || !recipientIds.length || new Set(recipientIds).size !== recipientIds.length) {
      return null
    }
    const recipients: Identity[] = []
    for (const id of recipientIds) {
      const person = roster.get(id)
      if (!person || person.role === 'member') {
        return null
      }
      recipients.push(person)
    }

    // Состав нельзя задавать в запросе или сокращать до тех, кто согласился.
    const participants = new Set(
      [...roster.values()].filter((person) => person.role === 'member').map((person) => person.userId),
    )
    // Даже для троих разрешена только общая фраза. Статистика закрыта при любом составе.
    if (participants.size < 3) {
      return null
    }
    current = {
      version: crypto.randomUUID(),
      workStep,
      recipients,
      participants,
      previews: new Set(),
      approvals: new Set(),
    }
    return current.version
  }

  function preview(actor: Actor) {
    if (!current || !isCurrent(actor) || !current.participants.has(actor.userId)) {
      return null
    }
    current.previews.add(actor.userId)
    return {
      companyId,
      teamId,
      version: current.version,
      purpose: 'team-meeting',
      recipients: current.recipients.map((person) => ({ ...person })),
      report: { workStep: current.workStep },
    }
  }

  function optIn(actor: Actor, version: string) {
    if (!current || current.version !== version || !isCurrent(actor) || !current.previews.has(actor.userId)) {
      return false
    }
    current.approvals.add(actor.userId)
    return true
  }

  function close(actor: Actor, version: string) {
    if (!current || current.version !== version || !isCurrent(actor) || !current.participants.has(actor.userId)) {
      return false
    }
    current = null
    return true
  }

  function read(actor: Actor, version: string, purpose: string) {
    if (
      !current || current.version !== version || purpose !== 'team-meeting' || !isCurrent(actor)
      || !current.recipients.some((person) => person.userId === actor.userId)
      || current.approvals.size !== current.participants.size
    ) {
      return null
    }
    return { workStep: current.workStep }
  }

  return {
    setMember,
    removeMember,
    propose,
    preview,
    optIn,
    decline: close,
    revoke: close,
    deleteData: (actor: Actor) => isCurrent(actor) && removeMember(actor.userId),
    read,
  }
}
