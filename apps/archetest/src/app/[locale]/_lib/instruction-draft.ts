import type { Locale } from '@/i18n/routing'
import type { ScaleCode } from '../_data/personality-types'
import type { ScaleConfidence } from './scoring-core'

export interface InstructionDraftInput {
  scores: Readonly<Partial<Record<ScaleCode, number>>>
  relevantCounts: Readonly<Partial<Record<ScaleCode, number>>>
  confidence: Readonly<Partial<Record<ScaleCode, ScaleConfidence>>>
  bankVersion: number
  scoringVersion: number
}

export const rowIds = ['observation', 'meaning', 'help', 'avoid', 'reply', 'own-step'] as const

export type InstructionDraftRowId = typeof rowIds[number]

export interface InstructionDraftRow {
  id: InstructionDraftRowId
  title: string
  phrase: string
  alternative: string
  workPhrase?: string
  /** Основание доступно автору и исключается из предпросмотра для адресата. */
  basis: string
}

export interface InstructionDraft {
  rows: readonly InstructionDraftRow[]
  signature: string
}

type RowCopy = Omit<InstructionDraftRow, 'id' | 'basis'> & { reason: string }

const rows: Record<Locale, Record<InstructionDraftRowId, RowCopy>> = {
  ru: {
    observation: {
      title: 'Что можно заметить',
      phrase: 'Я могу замолчать посреди разговора или на время перестать отвечать в переписке.',
      alternative: 'Когда разговор стихает, я иногда просто продолжаю заниматься своим делом.',
      reason: 'Пример того, что можно заметить со стороны. Проверьте, бывает ли так у вас.',
    },
    meaning: {
      title: 'Что это может значить',
      phrase:
        'Мне может быть хорошо в тишине. Иногда мне слишком много всего, трудно начать снова или я жду перемен после прежних попыток.',
      alternative:
        'Я могу захотеть вернуться к разговору позже или сначала увидеть, что изменилось одно конкретное действие.',
      reason: 'Одна пауза допускает разные объяснения. Ответы по этим шкалам могут пересекаться.',
    },
    help: {
      title: 'Что может помочь',
      phrase:
        'Если мы договорились вернуться к разговору, мне может помочь одно короткое приглашение. Я могу ответить позже.',
      alternative: 'Если мне просто хорошо в тишине, мы можем каждый заняться своим делом.',
      workPhrase: 'Если мы оба готовы продолжить обсуждение, мне может помочь один вопрос в рабочем чате.',
      reason: 'Короткое приглашение снижает нагрузку, если оба уже готовы вернуться к теме.',
    },
    avoid: {
      title: 'Чего лучше избегать',
      phrase: 'Если я прошу тишины, пожалуйста, остановись. Если я говорю «Я напишу», дождись моего сообщения.',
      alternative: 'Если я отказываюсь продолжать сейчас, пожалуйста, дай мне время без повторных вопросов.',
      reason: 'Просьбу остановиться можно выполнить сразу. Она действует в обе стороны.',
    },
    reply: {
      title: 'Как я могу сказать об этом',
      phrase: 'Мне нужна пауза. Когда смогу продолжить, я дам знать.',
      alternative: 'Если понадобится пауза, я могу попросить о ней. Позже сверимся, удобно ли продолжить.',
      workPhrase: 'Я беру паузу. Когда смогу продолжить, оставлю комментарий по одному вопросу.',
      reason: 'Короткая реплика даёт способ обозначить паузу и оставить решение о продолжении открытым.',
    },
    'own-step': {
      title: 'Что я беру на себя',
      phrase: 'Если мы договоримся о времени, я напишу к нему, даже если мне понадобится ещё пауза.',
      alternative:
        'Если разговоры ничего не меняют, я могу попросить об одном конкретном действии и потом решить, продолжать ли разговор.',
      reason: 'Так можно свериться с договорённостью по одному сообщению или действию.',
    },
  },
  en: {
    observation: {
      title: 'What you might notice',
      phrase: 'I might go quiet mid-conversation or stop replying to messages for a while.',
      alternative: 'When the conversation goes quiet, I might just carry on with what I was doing.',
      reason: 'This is an example of what someone might notice. See if it fits your experience.',
    },
    meaning: {
      title: 'What it might mean',
      phrase:
        'I might enjoy the quiet, feel overwhelmed, struggle to restart, or be waiting for something to change after earlier attempts.',
      alternative: 'I might want to talk later or see one specific action change first.',
      reason: 'A pause can have several explanations. Answers can overlap across these scales.',
    },
    help: {
      title: 'What might help',
      phrase:
        'If we’ve agreed to come back to the conversation, one brief invitation might help. I can reply when I’m ready.',
      alternative: 'If I’m enjoying the quiet, we can each carry on with what we’re doing.',
      workPhrase:
        'If we’re both ready to pick up the discussion, one question in our work chat might help me get started.',
      reason: 'A brief invitation makes it easier to pick up a topic when both people are ready.',
    },
    avoid: {
      title: 'What to avoid',
      phrase: 'If I ask for quiet, please stop. If I say I’ll reach out myself, please wait for me to do that.',
      alternative: 'If I say I can’t continue right now, please give me some time without more questions.',
      reason: 'A request to stop takes effect immediately. Either person can make that request.',
    },
    reply: {
      title: 'What I can say',
      phrase: 'I need a pause. I’ll let you know when I can continue.',
      alternative: 'If I need a pause, I can ask for one. We can check later if we’re both ready to continue.',
      workPhrase: 'I’m taking a pause. When I can continue, I’ll leave a comment on one item.',
      reason: 'A short reply can signal a pause and leave the decision to continue open.',
    },
    'own-step': {
      title: 'What I can do',
      phrase: 'If we agree on a time, I’ll check in by then, even if I need a longer pause.',
      alternative:
        'If talking hasn’t led to change, I can ask for one concrete action and then decide if I want to talk again.',
      reason: 'One message or action gives you a way to follow up on an agreement.',
    },
  },
}

type PrimarySuggestion = Pick<RowCopy, 'phrase' | 'workPhrase' | 'reason'>

const primarySuggestions: Record<Locale, Record<'help' | 'reply', PrimarySuggestion>> = {
  ru: {
    help: {
      phrase:
        'Если мне хорошо в тишине, можем каждый заняться своим. Если мы оба хотим вернуться к теме, мне может помочь один спокойный вопрос.',
      workPhrase:
        'Пока длится пауза, я могу продолжить свою задачу. Когда мы оба готовы, мне может помочь один вопрос в рабочем чате.',
      reason:
        'Можно дать место тишине и вернуться к теме с одним спокойным вопросом. Ответы по этим шкалам могут пересекаться.',
    },
    reply: {
      phrase: 'Если я ещё подбираю слова, могу сказать «Я всё ещё думаю об этом. Дам знать, когда смогу продолжить».',
      workPhrase: 'Я ещё обдумываю этот вопрос. Когда смогу продолжить, оставлю комментарий в документе.',
      reason: 'Короткий сигнал даёт время подобрать слова. Ответы по шкалам приведены отдельно.',
    },
  },
  en: {
    help: {
      phrase:
        'If I’m enjoying the quiet, we can each carry on with what we’re doing. If we both want to talk again, one gentle question might help me get started.',
      workPhrase:
        'During a pause, I can carry on with my task. When we’re both ready, one question in our work chat might help me get started.',
      reason:
        'You can leave room for quiet and return to the topic with one gentle question. Answers can overlap across these scales.',
    },
    reply: {
      phrase:
        'If I’m still finding the words, I can say “I’m still thinking about this. I’ll let you know when I can continue.”',
      workPhrase: 'I’m still thinking this through. When I can continue, I’ll leave a comment in the document.',
      reason: 'A short message gives you time to find the words. Answer counts are shown for each scale.',
    },
  },
}

// Для подсказок читаем только открытые оси автора. Доступ и новые ответы здесь не вычисляются.
type DraftScale = 'AVD' | 'SZD' | 'ALX'

const scaleLabels: Record<Locale, Record<DraftScale, string>> = {
  ru: { AVD: 'Чувствительность к оценке', SZD: 'Склонность к уединению', ALX: 'Трудность назвать чувства' },
  en: { AVD: 'Sensitivity to criticism', SZD: 'Preference for solitude', ALX: 'Difficulty naming feelings' },
}

const confidenceLabels: Record<Locale, Record<ScaleConfidence, string>> = {
  ru: {
    insufficient: 'недостаточная уверенность',
    low: 'низкая уверенность',
    moderate: 'умеренная уверенность',
    high: 'высокая уверенность',
  },
  en: {
    insufficient: 'insufficient confidence',
    low: 'low confidence',
    moderate: 'moderate confidence',
    high: 'high confidence',
  },
}

const russianAnswerNouns: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'ответ', few: 'ответа' }
const russianPlurals = new Intl.PluralRules('ru')
// Нижние границы low и moderate из расчёта профиля. Карты уверенности и числа ответов проверяются вместе.
const minAnswers = 5
const minModerateAnswers = 15
// Порог выбора запасной реплики. Он не классифицирует черту и не объясняет эпизод.
const alternatePhraseScore = 200 / 3

function getEvidence(input: InstructionDraftInput, code: DraftScale) {
  const count = input.relevantCounts[code]
  const answers = count !== undefined && Number.isSafeInteger(count) && count >= 0 ? count : null
  const value = input.scores[code]
  const score =
    answers !== null && answers > 0 && value !== undefined && Number.isFinite(value) && value >= 0 && value <= 100
      ? value
      : null
  return { code, answers, score, confidence: input.confidence[code] }
}

function formatEvidence({ code, answers, score, confidence }: ReturnType<typeof getEvidence>, locale: Locale) {
  const isRu = locale === 'ru'
  const scoreLabel = score === null
    ? (isRu ? 'балл отсутствует' : 'score unavailable')
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(score)}%`
  const answerLabel = formatAnswerCount(answers, locale)
  const parts = [scoreLabel, answerLabel]
  if (score !== null && answers !== null) {
    if (answers < minAnswers) {
      parts.push(isRu ? 'мало ответов' : 'too few answers')
    } else {
      parts.push(
        confidence
          ? confidenceLabels[locale][confidence]
          : (isRu ? 'уверенность неизвестна' : 'confidence unavailable'),
      )
    }
  }
  return `${scaleLabels[locale][code]} (${code}) ${parts.join(', ')}.`
}

function formatAnswerCount(answers: number | null, locale: Locale) {
  if (answers === null) {
    return locale === 'ru' ? 'число ответов неизвестно' : 'answer count unavailable'
  }
  const noun = locale === 'ru'
    ? russianAnswerNouns[russianPlurals.select(answers)] ?? 'ответов'
    : (answers === 1 ? 'answer' : 'answers')
  return `${answers} ${noun}`
}

function supportsPrimarySuggestion({ score, answers, confidence }: ReturnType<typeof getEvidence>) {
  return (score ?? 0) >= alternatePhraseScore && (answers ?? 0) >= minModerateAnswers
    && (confidence === 'moderate' || confidence === 'high')
}

export function buildInstructionDraft(input: InstructionDraftInput, locale: Locale): InstructionDraft {
  const isRu = locale === 'ru'
  const evaluation = getEvidence(input, 'AVD')
  const solitude = getEvidence(input, 'SZD')
  const feelings = getEvidence(input, 'ALX')
  // Сверка источника между порциями. Маркер не используется для разграничения доступа.
  const source = JSON.stringify([evaluation, solitude, feelings])
  let check = 0
  for (let i = 0; i < source.length; i++) { check = (Math.imul(31, check) + source.charCodeAt(i)) >>> 0 }
  const evaluationBasis = formatEvidence(evaluation, locale)
  const solitudeBasis = formatEvidence(solitude, locale)
  const feelingsBasis = formatEvidence(feelings, locale)
  const version = isRu
    ? `Банк v${input.bankVersion}, расчёт v${input.scoringVersion}.`
    : `Bank v${input.bankVersion}, scoring v${input.scoringVersion}.`

  const suggestSpecificQuestion = supportsPrimarySuggestion(evaluation)
  const suggestQuietOrQuestion = suggestSpecificQuestion && supportsPrimarySuggestion(solitude)
  const suggestNamingTheFactFirst = suggestSpecificQuestion && supportsPrimarySuggestion(feelings)
  // От пяти ответов можно показать необязательную формулировку. Основная реплика остаётся нейтральной.
  const suggestNamingTheFact = (feelings.score ?? 0) >= alternatePhraseScore && (feelings.answers ?? 0) >= minAnswers
    && feelings.confidence !== undefined && feelings.confidence !== 'insufficient'

  const primary: Partial<Record<InstructionDraftRowId, PrimarySuggestion>> = {
    help: suggestQuietOrQuestion ? primarySuggestions[locale].help : undefined,
    reply: suggestNamingTheFactFirst ? primarySuggestions[locale].reply : undefined,
  }
  const alternatives: Partial<Record<InstructionDraftRowId, string>> = {
    help: suggestSpecificQuestion
      ? (isRu
        ? 'Если мы оба готовы, мне может помочь конкретный вопрос без оценки, например «Хочешь вернуться к одному моменту?»'
        : 'If we’re both ready, I might find a specific, neutral question helpful, like “Would you like to revisit one part?”')
      : undefined,
    reply: suggestNamingTheFact
      ? (isRu
        ? 'Если я ещё подбираю слова, могу начать с простого «Я всё ещё думаю об этом разговоре».'
        : 'If I’m still finding the words, I can start with “I’m still thinking about our conversation.”')
      : undefined,
  }
  const scaleEvidence: Partial<Record<InstructionDraftRowId, string>> = {
    meaning: `${evaluationBasis} ${solitudeBasis}`,
    help: suggestQuietOrQuestion ? `${evaluationBasis} ${solitudeBasis}` : evaluationBasis,
    reply: suggestNamingTheFactFirst ? `${evaluationBasis} ${feelingsBasis}` : feelingsBasis,
  }
  const alternateReasons: Partial<Record<InstructionDraftRowId, string>> = {
    help: suggestSpecificQuestion
      ? (isRu ? 'Можно попробовать конкретный вопрос без оценки.' : 'You could try a specific, neutral question.')
      : undefined,
    reply: suggestNamingTheFact
      ? (isRu
        ? 'Можно начать с того, что происходит сейчас.'
        : 'You could start by saying what’s happening for you now.')
      : undefined,
  }
  return {
    signature: [input.bankVersion, input.scoringVersion, check.toString(16).padStart(8, '0')].join('.'),
    rows: rowIds.map((id) => {
      const baseline = rows[locale][id]
      const { reason, ...text } = { ...baseline, ...primary[id] }
      return {
        ...text,
        id,
        alternative: primary[id] ? baseline.phrase : alternatives[id] ?? baseline.alternative,
        basis: [scaleEvidence[id], primary[id] ? reason : alternateReasons[id] ?? reason, version].filter(Boolean).join(
          ' ',
        ),
      }
    }),
  }
}
