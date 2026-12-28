import type { QuizOptionData } from '../src/app/[locale]/_lib/scoring-core'
import { type DepthCode, depthItems, type PilotItem } from './bank-depth-items'
import { reserveItems } from './bank-reserve-items'

const frequencies = [
  ['Никогда или почти никогда', 'Never or almost never'],
  ['Редко', 'Rarely'],
  ['Часто', 'Often'],
  ['Почти каждый раз', 'Almost every time'],
]

const common = [
  'Вспомните такие случаи за последние шесть месяцев. Если их не было или трудно ответить, пропустите вопрос.',
  'Think of times like this over the past six months. If there were none or you cannot answer, skip this question.',
]
type PilotCode = DepthCode | 'RES_AFF' | 'HON'
const support = ['Учитывайте привычную помощь и напоминания.', 'Include your usual support and reminders.']
const relationship = [
  'Отвечайте об одних и тех же безопасных близких отношениях, которые хотите сохранить.',
  'Think of the same safe, close relationship you want to maintain.',
]
const context: Partial<Record<PilotCode, string[]>> = {
  INA: support,
  HYI: support,
  AAX: relationship,
  AAV: relationship,
  SPEC_INT: [
    'Выберите одно любимое занятие или тему для всей серии.',
    'Choose one favourite activity or topic for this set of questions.',
  ],
}

function newCards(series: 'D1' | 'R1', items: readonly PilotItem<PilotCode>[]) {
  return items.map(({ id, ru, en }) => {
    const code = id.split('-')[0] as PilotCode
    const note = (locale: 0 | 1) => [context[code]?.[locale], common[locale]].filter(Boolean).join(' ')
    return { id: series + '-' + id, code, scenario: ru + '\n\n' + note(0), scenarioEn: en + '\n\n' + note(1) }
  })
}

/** Точная редакция AT-121. Сидирование не зависит от наличия методички и её разметки. */
const priorNote = [
  'Вспомните подходящие ситуации за последние шесть месяцев. Если таких ситуаций не было или вы не можете ответить, пропустите вопрос.',
  'Think of situations like this over the past six months. If there were none or you cannot answer, skip this question.',
]
const priorItems = [
  {
    id: 'P1-INA-10',
    code: 'INA',
    ru: 'Как часто при чтении в тишине вы вдруг ищете место в абзаце, потому что перестали следить за строкой?',
    en:
      'How often, while reading in a quiet place, do you find yourself looking for your place in a paragraph because you lost track of the line?',
  },
  {
    id: 'P1-INA-11',
    code: 'INA',
    ru:
      'Как часто вы помните только первый из двух знакомых шагов, которые вам только что назвали, когда уже пора выполнять второй?',
    en:
      'How often, when someone has just told you two familiar steps, can you remember only the first by the time you need to do the second?',
  },
  {
    id: 'P1-INA-12',
    code: 'INA',
    ru: 'Как часто, придя в другую комнату за нужной вещью, вы на короткое время забываете, зачем туда пошли?',
    en: 'How often, after going into another room to get something you need, do you briefly forget why you went there?',
  },
  {
    id: 'P1-HYI-10',
    code: 'HYI',
    ru:
      'Как часто, пока дома ждёте несколько минут, вы начинаете ходить туда-сюда, хотя в этот момент вам никуда не нужно?',
    en:
      'How often, while waiting a few minutes at home, do you start pacing even though you don’t need to go anywhere at that moment?',
  },
  {
    id: 'P1-HYI-11',
    code: 'HYI',
    ru:
      'Как часто при онлайн-записи вы нажимаете кнопку подтверждения сразу, хотя собирались перед этим немного выждать?',
    en:
      'How often, when making a booking online, do you press confirm right away even though you intended to wait a little first?',
  },
  {
    id: 'P1-HYI-12',
    code: 'HYI',
    ru: 'Как часто за тихим делом в одиночку вы замечаете по звуку, что постукиваете предметом по столу?',
    en:
      'How often, while doing something quiet on your own, does the sound make you notice that you are tapping an object on the table?',
  },
] as const

export function bankV5Cards() {
  const prior = priorItems.map(({ id, code, ru, en }) => ({
    id,
    code,
    scenario: ru + '\n\n' + priorNote[0],
    scenarioEn: en + '\n\n' + priorNote[1],
  }))
  return [...newCards('D1', depthItems), ...prior, ...newCards('R1', reserveItems)].map(({ code, ...card }) => {
    const options = frequencies.map(([text, textEn], position): QuizOptionData => {
      const weight = code === 'HON' ? 3 - position : position
      return { text, textEn, scoring: weight ? { [code]: weight } : {} }
    })
    return { ...card, code, options }
  })
}
