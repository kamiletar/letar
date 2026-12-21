import { getGrowthPractices } from '../_data/growth-practices'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { getScaleLevel } from './scoring-core'

type Reading = readonly [example: string, strength: string, trap: string, practice: string]

// Название параметра остаётся уместным и при нуле, и до первого ответа.
const names: Partial<Record<PersonalityTypeCode, readonly [string, string]>> = {
  PAR: ['Настороженность', 'Vigilance'],
  SZD: ['Самостоятельность', 'Independence'],
  SZT: ['Необычные ассоциации', 'Unusual associations'],
  ANT: ['Отношение к риску', 'Attitude to risk'],
  BOR: ['Чувствительность к отказу', 'Sensitivity to rejection'],
  HIS: ['Выразительность', 'Expressiveness'],
  NAR: ['Потребность в признании', 'Need for recognition'],
  AVD: ['Чувствительность к оценке', 'Sensitivity to criticism'],
  DEP: ['Опора на других', 'Reliance on others'],
  OBC: ['Внимание к деталям', 'Attention to detail'],
}
export function traitName(code: PersonalityTypeCode, ru: boolean) {
  return names[code]?.[ru ? 0 : 1]
}

// Низкий балл означает мало совпадений с ключом. У разных вариантов с нулём
// могут быть разные причины, поэтому обратное качество человеку не приписываем.
const lowReadings: Partial<Record<PersonalityTypeCode, Record<'ru' | 'en', Reading>>> = {
  PAR: {
    ru: [
      'Короткий ответ коллеги можно принять буквально, без поисков скрытого смысла.',
      'Так бывает легче продолжить дело без лишних догадок.',
      'За коротким «ладно» иногда остаются разные представления о сроке.',
      'Перед началом работы уточните, к какому дню нужен результат.',
    ],
    en: [
      'You might take a brief reply at face value without looking for hidden motives.',
      'This can make it easier to get on with the work.',
      'A quick “fine” can hide different expectations about timing.',
      'Before starting, check which day the result is due.',
    ],
  },
  SZD: {
    ru: [
      'Когда мысль ещё не оформилась, может быть удобно обсудить её с кем-то.',
      'Вопрос собеседника помогает увидеть, чего не хватает в плане.',
      'Чужое мнение иногда заглушает собственную идею.',
      'Запишите первую мысль перед обсуждением. После встречи сравните оба решения.',
    ],
    en: [
      'Talking things through may help while an idea is still taking shape.',
      'A question can reveal a gap in the plan.',
      'Another opinion can drown out your own idea.',
      'Write down your first thought before the discussion. Compare the two solutions afterwards.',
    ],
  },
  SZT: {
    ru: [
      'Два похожих события могут показаться простым совпадением.',
      'Так легче опереться на то, что можно проверить.',
      'Иногда неожиданная параллель подсказывает новый ход.',
      'Вспомните, где уже встречали похожую задачу. Проверьте, сработает ли тот же подход здесь.',
    ],
    en: [
      'Two similar events might seem like a coincidence.',
      'This can help you focus on what you can verify.',
      'An unexpected parallel can sometimes suggest a new approach.',
      'Think of a similar problem you have solved before. Test whether the same approach works here.',
    ],
  },
  ANT: {
    ru: [
      'Например, когда предлагают обойти правило ради выгоды, можно сохранить договорённость.',
      'Тогда люди, которые на неё рассчитывали, могут придерживаться своих планов.',
      'Привычное правило иногда мешает, даже если когда-то было полезным.',
      'Если порядок устарел, предложите одно изменение и обсудите его с теми, кого оно затронет.',
    ],
    en: [
      'When a shortcut offers a personal advantage, one option is to stick to the agreement.',
      'People relying on the agreement can keep their plans.',
      'A once useful rule can sometimes get in the way.',
      'If a rule feels outdated, suggest one change and discuss it with the people affected.',
    ],
  },
  BOR: {
    ru: [
      'Если друг отменил встречу, можно спокойно подобрать новый день, даже когда обидно.',
      'Пауза помогает договориться о следующем шаге.',
      'Без слов другу может быть трудно заметить ваше огорчение.',
      'Если встреча была важна, скажите об этом, когда предложите новую дату.',
    ],
    en: [
      'If a friend cancels, you might calmly find another day even if you feel hurt.',
      'A pause can make it easier to agree on a next step.',
      'Your friend might miss your disappointment unless you mention it.',
      'If the meeting mattered to you, say so when you suggest another date.',
    ],
  },
  HIS: {
    ru: [
      'Даже хорошей новостью иногда хочется поделиться в тихом разговоре вдвоём.',
      'Так остаётся место для отклика собеседника.',
      'По сдержанному рассказу трудно догадаться, как сильно вас радует событие.',
      'Назовите одну деталь, которой хочется порадоваться вместе.',
    ],
    en: [
      'Even good news might feel right to share in a quiet conversation.',
      'This can leave room for the other person to respond.',
      'A quiet delivery can make it hard to tell how excited you are.',
      'Mention one detail you would like to celebrate together.',
    ],
  },
  NAR: {
    ru: [
      'Можно спокойно обходиться без похвалы и всё же хотеть, чтобы ваш вклад заметили.',
      'При обсуждении работы бывает легче сосредоточиться на самом результате.',
      'Если не назвать свою часть работы, окружающие могут о ней не узнать.',
      'Подводя итоги, назовите одно своё решение и объясните, что оно изменило для команды.',
    ],
    en: [
      'You may feel comfortable without praise and still want your contribution to be noticed.',
      'It can be easier to keep a discussion focused on the work.',
      'If you leave your part unspoken, others might miss it.',
      'When sharing results, name one decision you made and explain what it changed for the team.',
    ],
  },
  AVD: {
    ru: [
      'Иногда удаётся показать черновик, даже когда есть риск услышать критику.',
      'Ранний отклик помогает исправить ошибку с меньшими затратами.',
      'Без уточнения задачи собеседник может оценить детали, которые вы ещё меняете.',
      'Показывая черновик, назовите один вопрос, по которому уже нужен отклик.',
    ],
    en: [
      'You might share a draft even when criticism is possible.',
      'Early feedback can make a mistake easier to fix.',
      'Someone may comment on details you are still changing.',
      'When sharing a draft, name one question you are ready for feedback on.',
    ],
  },
  DEP: {
    ru: [
      'В знакомом деле иногда удобно сделать выбор без одобрения близких.',
      'Так можно двигаться в своём темпе.',
      'Если решение общее, у другого человека могут быть свои ограничения.',
      'Перед общим решением расскажите о своём варианте и узнайте, что важно другому.',
    ],
    en: [
      'A familiar decision may feel comfortable without someone else’s approval.',
      'This lets you move at your own pace.',
      'Someone who shares the decision may have constraints of their own.',
      'Before a joint decision, share your preference and ask what matters to the other person.',
    ],
  },
  OBC: {
    ru: [
      'Когда условия меняются, можно начать с общего плана и уточнить детали по ходу.',
      'Так бывает проще попробовать несколько вариантов.',
      'В спешке легко упустить требование, от которого зависит приёмка работы.',
      'До начала работы назовите один обязательный критерий. Перед сдачей проверьте его.',
    ],
    en: [
      'When conditions change, you might start with a rough plan and fill in details later.',
      'This can make it easier to try several options.',
      'In a rush, it is easy to miss a requirement that matters for sign-off.',
      'Pick one essential requirement before starting. Check it again before delivery.',
    ],
  },
}

export function getTraitReading(code: PersonalityTypeCode, score: number, lang: 'ru' | 'en') {
  if (getScaleLevel(score) === 'minimal') {
    const parts = lowReadings[code]?.[lang]
    return parts && { parts, index: null }
  }
  const practices = getGrowthPractices(code)
  const index = practices.findIndex((item) => item.example)
  const practice = practices[index]
  const example = practice?.example?.[lang]
  if (!example) { return }
  return { example, index, practice }
}
