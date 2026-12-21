// Владелец входит в команду автоматически. В запросе и закладке только его контакты.
export const minContacts = 2
export const maxContacts = 7

export function validTeam(ids: string[]) {
  return ids.length >= minContacts && ids.length <= maxContacts && new Set(ids).size === ids.length
}
