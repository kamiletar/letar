import { ADAPTER_INSTALL, type AdapterKey } from './adapter-install'

export function buildPrompt(key: AdapterKey, lang: 'ru' | 'en', assistant: 'Codex' | 'Claude') {
  const stack = ADAPTER_INSTALL[key]
  const docs = 'https://forms.letar.best/' + lang + '/docs/'
  const query = '?fw=' + stack.framework + '&variant=' + key
  const task = lang === 'ru'
    ? 'Создай форму на TypeScript для выбранного стека. Поля — имя (не менее двух символов после обрезки пробелов) и email. Проверь их через Zod 4. Покажи ошибки рядом с полями и переведи фокус к первой ошибке. При успехе покажи подтверждение локально. Не сохраняй и не отправляй данные. Приведи готовый код с импортами и тест пустой и успешной отправки. Проверь публичный API пакета. Не переноси API других адаптеров.'
    : 'Build a TypeScript form for the selected stack. Validate a name (at least two trimmed characters) and email with Zod 4. Show inline errors and focus the first invalid field. Confirm success locally without storing or sending data. Include complete imports and a test for empty and valid submissions. Verify the public package API. Do not assume APIs from other adapters.'
  return [
    assistant + ', ' + task,
    key + ' · ' + stack.packageName,
    stack.requirements[lang],
    stack.npmUrl,
    docs + 'quick-start' + query,
    docs + 'fields' + query + '#examples',
  ].join('\n')
}
