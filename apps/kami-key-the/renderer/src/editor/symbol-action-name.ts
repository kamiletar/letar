import { toUnicode } from './keyboard-data'

export function symbolActionName(char: string, label?: string): string {
  if (char === '\u0301') {
    return 'ударение ' + toUnicode(char)
  }
  if (char === '\u2009') {
    return 'тонкий пробел ' + toUnicode(char)
  }
  if (!char.trim()) {
    return (label || 'пробел') + ' ' + toUnicode(char)
  }
  if (!label || label.startsWith(char)) {
    return label || char
  }
  return label + ' ' + char
}
