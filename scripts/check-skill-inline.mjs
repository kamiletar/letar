import { check, skills } from './check-skill-common.mjs'

// Сканируем только синтаксис. Текст между кавычками не должен попасть в вывод.
check(() => {
  let active = 0, examples = 0, count = 0
  for (const { path, text } of skills()) {
    count++
    let fence = ''
    const lines = text.split('\n')
    for (const [index, line] of lines.entries()) {
      const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
      const dynamic = !fence && marker?.[2].trim() === '!'
      if (marker) {
        if (!fence) { fence = marker[1] }
        else if (marker[1].startsWith(fence) && !marker[2].trim()) { fence = '' }
      }
      if (/(?<!\\)!`[^`]/.test(line) || dynamic) {
        const example = Boolean(fence) && !dynamic
        console.log(path + ':' + (index + 1), example ? 'пример' : 'подстановка')
        if (example) { examples++ }
        else { active++ }
      }
    }
  }
  console.log(`Навыков: ${count}, подстановок: ${active}, примеров: ${examples}`)
  return active
})
