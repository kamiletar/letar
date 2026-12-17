import type { Kind } from './model'

type Variant = '00' | '01' | '02' | '11' | '12' | '22'
interface Examples {
  index: number
  plans: Record<Variant, [string, string]>
}

// Для ситуаций с приглашения даём конкретный первый шаг под каждую пару ответов.
export const examples: Record<Exclude<Kind, 'home' | 'couple'>, Examples> = {
  friends: {
    index: 0,
    plans: {
      '00': [
        'Обменяемся шутками, которые поймём только мы. Можно просто посмеяться, без отчёта за месяцы тишины.',
        'We’ll trade jokes only we would get. A laugh is enough, without accounting for the months of silence.',
      ],
      '01': [
        'Отправим знакомую шутку с парой тёплых слов. Например, «Помнишь, как мы смеялись? Скучаю».',
        'We’ll send a familiar joke with a warm line like “This reminded me of us laughing together. I miss you.”',
      ],
      '02': [
        'Начнём со смешной картинки и предложим короткую встречу. Оставим возможность просто ответить на шутку.',
        'We’ll send a funny picture and suggest a short catch-up. A reply to the joke alone is welcome too.',
      ],
      '11': [
        'На этой неделе каждый напишет, по чему из наших общих затей скучает больше всего.',
        'This week we’ll each write about something we miss doing together.',
      ],
      '12': [
        'Скажем, что скучали, и предложим время для встречи. Если оно не подойдёт, договоримся вернуться к вопросу позже.',
        'We’ll say we missed each other and suggest a time to meet. If it doesn’t work, we’ll agree when to try again.',
      ],
      '22': [
        'Каждый предложит по два удобных времени для встречи или звонка. Выберем первое совпадение.',
        'We’ll each offer two times for a visit or call and pick the first match.',
      ],
    },
  },
  family: {
    index: 6,
    plans: {
      '00': [
        'Перед советом спросим «Хочешь услышать моё мнение?» и дождёмся ответа.',
        'Before giving advice we’ll ask “Would you like my opinion?” and wait for an answer.',
      ],
      '01': [
        'Сначала спросим, интересен ли похожий опыт. Если да, расскажем о своём случае и оставим выбор собеседнику.',
        'We’ll ask whether a similar experience would help. If so, we’ll share our own story and leave the decision to the other person.',
      ],
      '02': [
        'Сначала признаем право другого на свой выбор. Если захочется обсудить варианты, тот, кто принимает решение, сам попросит совета.',
        'First we’ll acknowledge each other’s choice. Whoever is making the decision can ask for advice if they want to explore options.',
      ],
      '11': [
        'Поделимся похожей историей только по просьбе. В конце спросим, что в ней пригодилось.',
        'We’ll share a similar story only when asked, then check what was useful.',
      ],
      '12': [
        'Услышав о решении, поблагодарим за доверие. О своём похожем опыте расскажем только по прямой просьбе.',
        'When told about a decision we’ll thank the person for trusting us. We’ll share our own experience only if asked.',
      ],
      '22': [
        'Когда кто-то сообщит о своём выборе, ответим «Спасибо, что рассказываешь» и не будем предлагать альтернативы.',
        'When one of us shares a choice, we’ll say “Thanks for telling me” and let the decision stand.',
      ],
    },
  },
  work: {
    index: 5,
    plans: {
      '00': [
        'Оставим замечания у конкретных фрагментов черновика. Для каждого укажем, обязательна ли правка.',
        'We’ll comment on specific passages in the draft and mark whether each change is required.',
      ],
      '01': [
        'Сначала отметим места в черновике, которые стоит обсудить. Поговорим о них лично и запишем итог рядом с каждым комментарием.',
        'We’ll flag passages in the draft, discuss them privately and record the outcome beside each comment.',
      ],
      '02': [
        'Первым комментарием обозначим главное препятствие. Мелкие замечания оставим прямо у соответствующих фрагментов.',
        'Our first comment will identify the main obstacle. We’ll attach smaller notes to the relevant passages.',
      ],
      '11': [
        'Выделим десять минут на разговор наедине. В конце сверим, какие правки нужны к следующей версии.',
        'We’ll set aside ten minutes for a private conversation and confirm what needs changing in the next version.',
      ],
      '12': [
        'До личного разговора отправим один главный вопрос. В конце встречи сверим, удалось ли на него ответить.',
        'We’ll send one key question before a private conversation and check at the end whether we answered it.',
      ],
      '22': [
        'Перед обзором каждый запишет один главный вопрос. Начнём с того, который сильнее влияет на результат.',
        'Before the review we’ll each write down one question and start with the one that matters most to the outcome.',
      ],
    },
  },
}

export function agreement(kind: Kind, index: number, lang: string, a: number | null, b: number | null) {
  if (kind === 'couple' || kind === 'home' || a === null || b === null) { return }
  const example = examples[kind]
  if (index !== example.index) { return }
  const key = (String(Math.min(a, b)) + Math.max(a, b)) as Variant
  return example.plans[key][lang === 'ru' ? 0 : 1]
}
