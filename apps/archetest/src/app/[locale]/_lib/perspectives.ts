// Порядок фиксирован для обеих локалей. Новые вопросы требуют новой версии кода.
export const VIEW_CODES = ['PAR', 'SZD', 'SZT', 'ANT', 'BOR', 'HIS', 'NAR', 'AVD', 'DEP', 'OBC'] as const
export const frequencies = ['skip', 'rare', 'sometimes', 'often'] as const
export function encodeView(choices: string) {
  return /^[0-3]{10}$/.test(choices) && /[123]/.test(choices)
    ? 'AT1-' + choices.slice(0, 5) + '-' + choices.slice(5)
    : ''
}
export function decodeView(input: string) {
  const code = input.trim().toUpperCase()
  const match = /^AT1-([0-3]{5})-([0-3]{5})$/.exec(code)
  if (!match) { return null }
  const choices = match[1] + match[2]
  return encodeView(choices) === code ? choices : null
}
export function compareViews(mine: string, other: string) {
  if (!encodeView(mine) || !encodeView(other)) { return [] }
  return VIEW_CODES.flatMap((_, index) =>
    mine[index] === '0' || other[index] === '0' ? [] : [{ index, same: mine[index] === other[index] }]
  )
}
