import { getCharacterReading } from '../_data/character-readings'
import type { PersonalityTypeCode } from '../_data/personality-types'

export const layouts = {
  square: { height: 1080, top: 82, bottom: 695, horizon: 875, size: 104 },
  album: { height: 1350, top: 108, bottom: 865, horizon: 1060, size: 116 },
  story: { height: 1920, top: 320, bottom: 1240, horizon: 1490, size: 124 },
}
export const albumWidth = 1080
export type AlbumFormat = keyof typeof layouts
export type FrameId =
  | 'cover'
  | 'strength'
  | 'scene'
  | 'example'
  | 'request'
  | 'question'
  | `guide-${string}`
  | `scales-${number}`
  | 'triads'

export interface AlbumGraphic {
  kind: 'scales' | 'triads'
  rows: { code: PersonalityTypeCode; label: string; value: number; percent: string }[]
  groups?: [string, string]
}

export interface DraftFrame {
  id: FrameId
  text: string
  included: boolean
  heading?: string
  graphic?: AlbumGraphic
}

// Только авторские варианты к открытым сюжетам отчёта. Состояния, триады и личные записи сюда не попадают.
type Story = [cover: string, scene: string, request: string]
const stories: Partial<Record<PersonalityTypeCode, { ru: Story; en: Story }>> = {
  PAR: {
    ru: [
      'Почему я переспрашиваю?',
      'Если в переписке меняется срок, я хочу сверить планы, пока у нас есть время.',
      'Если планы поменялись, скажи мне об этом прямо. Давай договоримся заново.',
    ],
    en: [
      'Why do I ask twice?',
      'If a deadline changes in a message, I want to check our plans while we still have time.',
      'If plans change, please tell me directly. Let’s agree on a new plan.',
    ],
  },
  SZD: {
    ru: [
      'О чём я молчу?',
      'После шумного обсуждения мне легче собрать мысли в тишине.',
      'Если я беру паузу, давай решим, когда вернёмся к разговору.',
    ],
    en: [
      'What’s behind my silence?',
      'After a lively discussion I find it easier to put my thoughts together in a quiet place.',
      'When I need a pause, let’s pick a time to talk again.',
    ],
  },
  SZT: {
    ru: [
      'Почему я вдруг меняю тему?',
      'Посреди разговора я могу вспомнить что-то совсем из другой области. Иногда там и есть подсказка.',
      'Если я вдруг меняю тему, спроси, какую связь я вижу.',
    ],
    en: [
      'Why do I change the subject?',
      'In the middle of a conversation I may think of a completely different subject. Sometimes that’s where I find a clue.',
      'If I jump to a new topic, ask me how the two ideas connect.',
    ],
  },
  HIS: {
    ru: [
      'Почему у меня на всё есть история?',
      'Когда в новой компании повисает тишина, мне хочется рассказать что-нибудь смешное.',
      'Если я перебиваю тебя своей историей, напомни мне, что у твоей ещё есть продолжение.',
    ],
    en: [
      'Why do I always have a story?',
      'When the room goes quiet around people I’ve just met, I feel like telling a funny story.',
      'If I jump in with a story of my own, remind me there’s more to yours.',
    ],
  },
  AVD: {
    ru: [
      'Зачем я подбираю слова?',
      'Перед встречей я думаю о том, что меня могут спросить. Так мне проще подобрать пример.',
      'Спроси, что я думаю, даже если у меня пока только набросок идеи.',
    ],
    en: [
      'Why do I take time to find the words?',
      'Before a meeting I think about the questions people might ask. It helps me find an example.',
      'Ask me what I think, even when my idea is still taking shape.',
    ],
  },
  DEP: {
    ru: [
      'Зачем я спрашиваю твоего совета?',
      'Перед важным выбором я хочу услышать ещё одно мнение. Так я замечаю то, что могло ускользнуть.',
      'Когда прошу совета, расскажи, на что ты обращаешь внимание. А потом спроси, чего хочется мне.',
    ],
    en: [
      'Why do I ask for your advice?',
      'Before a big decision I like to hear another point of view. It helps me notice things I might have missed.',
      'When I ask for advice, tell me what stands out to you. Then ask what I want.',
    ],
  },
  OBC: {
    ru: [
      'Почему я проверяю ещё раз?',
      'Перед отправкой я могу ещё раз сверить цифры. Иногда одна строчка меняет весь итог.',
      'Если мы спешим, давай решим вместе, что точно нужно проверить.',
    ],
    en: [
      'Why do I check one more time?',
      'Before I send something I may check the numbers again. Sometimes a single line changes the total.',
      'If we’re in a hurry, let’s decide together what really needs checking.',
    ],
  },
}

export function makeAlbum(code: PersonalityTypeCode | undefined, locale: string): DraftFrame[] {
  const ru = locale === 'ru'
  const story = code && stories[code]?.[ru ? 'ru' : 'en']
  const motto = code && story && getCharacterReading(code, locale)?.motto
  const draft: DraftFrame[] = []
  function add(id: FrameId, text: string, included = true) {
    draft.push({ id, text, included })
  }
  add('cover', story?.[0] ?? (ru ? 'Как нам лучше понять друг друга?' : 'How can we understand each other better?'))
  if (motto) { add('strength', motto) }
  if (story) { add('scene', story[1]) }
  add('example', '', false)
  add(
    'request',
    story?.[2] ?? (ru
      ? 'Если мои слова звучат двусмысленно, спроси меня, что я имею в виду.'
      : 'If my words are unclear, please ask me what I mean.'),
  )
  add(
    'question',
    ru
      ? 'Теперь ты знаешь обо мне немного больше. А что мне стоит знать о тебе?'
      : 'Now you know a little more about me. What should I know about you?',
  )
  return draft
}

export function albumFrames(draft: DraftFrame[], locale = 'ru') {
  return draft.filter((frame) => frame.included).map(({ id, text, heading, graphic }, index) => ({
    id,
    text: text.trim().replace(/\s+/g, ' '),
    fileName: String(index + 1).padStart(2, '0') + '.png',
    address: id === 'question' && !heading
      ? (locale === 'ru' ? 'archetest.letar.best' : 'archetest.letar.best/en')
      : undefined,
    ...(heading && { heading }),
    ...(graphic && { graphic }),
  }))
}

export function albumFrameText(frame: ReturnType<typeof albumFrames>[number]) {
  const graphic = frame.graphic
  const facts = graphic?.rows.map(({ label, percent }) => `${label} · ${percent}`) ?? []
  const details = graphic?.groups
    ? [graphic.groups[0], ...facts.slice(0, 3), graphic.groups[1], ...facts.slice(3)]
    : facts
  return [frame.heading, frame.text, ...details, frame.address].filter(Boolean).join(' ')
}

export function moveFrame(draft: DraftFrame[], id: FrameId, step: -1 | 1) {
  const order = draft.filter((frame) => frame.included)
  const other = order[order.findIndex((frame) => frame.id === id) + step]
  const current = order.find((frame) => frame.id === id)
  if (!other || !current) { return draft }
  return draft.map((frame) => frame === current ? other : frame === other ? current : frame)
}
