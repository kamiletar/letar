import type { TeamMember } from './policy'

const episodes = new Map([
  ['feedback', 'В комментарии к макету предложили изменить заголовок. Мне неясно, обязательна ли правка.'],
  ['pause', 'Я попросил паузу в переписке. Мы не договорились, когда продолжим разговор.'],
])

type Invitation = {
  employee: TeamMember
  recipient: TeamMember
  episode: string
  approved: boolean
}

function material({ employee, episode }: Invitation) {
  return { employee: { userId: employee.userId, name: employee.name }, episode }
}

/**
 * AT-230. Вымышленные данные, одна действующая роль на аккаунт.
 * Управление составом и выдача сессий принадлежат доверенной стороне симуляции.
 * Пользователь получает только свою сессию. Прочитанное специалист может запомнить.
 */
export function createConsultationPrototype(members: readonly TeamMember[]) {
  const roster = new Map<string, TeamMember>()
  const invitations = new Map<string, Invitation>()

  function invalidate(person: TeamMember) {
    for (const [version, entry] of invitations) {
      if (entry.employee === person || entry.recipient === person) {
        invitations.delete(version)
      }
    }
  }

  function removeMember(userId: string) {
    const person = roster.get(userId)
    if (person) {
      invalidate(person)
      roster.delete(userId)
    }
  }

  function setMember({ companyId, teamId, userId, name, role }: TeamMember) {
    removeMember(userId)
    if (!companyId.trim() || !teamId.trim() || !userId.trim() || !name.trim()) {
      throw new Error('Неполные данные участника')
    }
    roster.set(userId, { companyId, teamId, userId, name, role })
  }

  for (const person of members) {
    if (roster.has(person.userId)) {
      throw new Error('Нельзя совмещать роли в одной записи')
    }
    setMember(person)
  }

  function session(userId: string) {
    // При повторном входе в команду даже с той же ролью запись будет другой.
    const actor = roster.get(userId)

    function preview(recipientId: string, episodeId: string) {
      const recipient = roster.get(recipientId)
      const episode = episodes.get(episodeId)
      if (
        actor?.role !== 'member' || roster.get(userId) !== actor || !episode
        || recipient?.role !== 'psychologist' || actor.companyId !== recipient.companyId
        || actor.teamId !== recipient.teamId
      ) {
        return null
      }
      // У сотрудника только одно актуальное предложение. Даже повтор того же текста требует согласия.
      invalidate(actor)
      const version = crypto.randomUUID()
      const entry = { employee: actor, recipient, episode, approved: false }
      invitations.set(version, entry)
      return {
        companyId: actor.companyId,
        teamId: actor.teamId,
        version,
        purpose: 'consultation',
        recipient: { userId: recipient.userId, name: recipient.name, role: recipient.role },
        material: material(entry),
      }
    }

    function optIn(version: string) {
      const entry = invitations.get(version)
      if (!entry || entry.employee !== actor) {
        return false
      }
      entry.approved = true
      return true
    }

    function read(version: string, purpose: string) {
      const entry = invitations.get(version)
      return purpose === 'consultation' && entry?.approved && entry.recipient === actor ? material(entry) : null
    }

    function revoke(version: string) {
      const entry = invitations.get(version)
      if (!entry || (entry.employee !== actor && !(entry.approved && entry.recipient === actor))) {
        return false
      }
      return invitations.delete(version)
    }

    return { preview, optIn, read, revoke }
  }

  return { session, setMember, removeMember }
}
