import type { Locale } from '@/i18n/routing'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { canInterpretProfileScale, getProfileScale } from './profile-sections'
import { CONFIDENCE_THRESHOLDS, type ScaleConfidence } from './scoring-core'

interface SuggestionCopy {
  title: string
  scale: string
  possibility: string
  action: string
  phrase: string
}

const situations: ReadonlyArray<{ code: PersonalityTypeCode } & Record<Locale, SuggestionCopy>> = [
  {
    code: 'INA',
    ru: {
      title: 'Фокус и время статуса',
      scale: 'Внимание и организация',
      possibility: 'Возможно, после серии сообщений вам трудно вернуться к задаче.',
      action: 'Согласуйте время ближайшего статуса и отдельно оговорите, в каком случае можно прервать работу.',
      phrase: 'Пришлю статус в три, даже если ещё работаю. Если до этого что-то заблокирует команду, напишите сразу.',
    },
    en: {
      title: 'Focus time and updates',
      scale: 'Attention and organization',
      possibility: 'It may take you a while to get back to a task after a burst of messages.',
      action: 'Agree on the next update time and what would warrant an interruption before then.',
      phrase:
        'I’ll post an update at 3, even if I’m still working. If something blocks the team before then, message me.',
    },
  },
  {
    code: 'OBC',
    ru: {
      title: 'Ясная задача',
      scale: 'Добросовестность',
      possibility: 'Возможно, без критериев готовности вам трудно решить, где остановиться.',
      action: 'Сверьте ожидаемый результат и выберите, что можно отложить до следующей версии.',
      phrase: 'Сверим, что считаем готовым. Я пришлю черновик с двумя вариантами, а оформление оставлю на потом.',
    },
    en: {
      title: 'A clear task',
      scale: 'Conscientiousness',
      possibility: 'It may be harder to know when to stop if the task has no clear definition of done.',
      action: 'Agree on the deliverable and what can wait until the next version.',
      phrase: 'Let’s agree on what counts as done. I’ll send a draft with two options and leave formatting for later.',
    },
  },
  {
    code: 'AVD',
    ru: {
      title: 'Обратная связь',
      scale: 'Чувствительность к оценке',
      possibility: 'Возможно, общая оценка работы оставляет вас в догадках о том, что изменить.',
      action: 'Попросите показать один конкретный пример и согласуйте правку, с которой начнёте.',
      phrase: 'Покажите один фрагмент, где стало непонятно. Давайте решим, что я изменю в нём первым.',
    },
    en: {
      title: 'Feedback',
      scale: 'Sensitivity to criticism',
      possibility: 'Broad feedback may leave you guessing about what to change.',
      action: 'Ask for one concrete example and agree on the first change you’ll make.',
      phrase: 'Please show me one spot where it became unclear. Let’s pick the first change I’ll make there.',
    },
  },
  {
    code: 'ALX',
    ru: {
      title: 'Пауза в обсуждении',
      scale: 'Трудность назвать чувства',
      possibility: 'В напряжённом обсуждении вам, возможно, легче сформулировать реакцию после короткой паузы.',
      action: 'Назовите время возвращения. Выйдите на связь в этот срок и скажите, какой пункт готовы обсудить.',
      phrase: 'Мне нужно десять минут. Вернусь к обсуждению и скажу, с какого пункта могу начать.',
    },
    en: {
      title: 'A pause in discussion',
      scale: 'Difficulty naming feelings',
      possibility: 'In a tense discussion, it may be easier to put your reaction into words after a short break.',
      action: 'Say when you’ll check back. Follow up at that time and name one point you’re ready to discuss.',
      phrase: 'I need ten minutes. I’ll come back and tell you which point I’m ready to start with.',
    },
  },
  {
    code: 'KAN',
    ru: {
      title: 'Договорённости и исключения',
      scale: 'Принципы и уважение выбора',
      possibility:
        'Возможно, вам легче обсуждать исключение из договорённости, когда ясно, кого оно затронет и почему.',
      action: 'Назовите причину исключения и вместе решите, когда это правило будет действовать снова.',
      phrase:
        'Давайте запишем, зачем делаем исключение, и договоримся, в каких похожих случаях применим то же правило.',
    },
    en: {
      title: 'Agreements and exceptions',
      scale: 'Principles and respect for choice',
      possibility: 'It may be easier to discuss an exception when you know who it affects and why.',
      action: 'State why you’re making the exception and agree on when the rule will apply again.',
      phrase: 'Let’s write down why we’re making an exception and when we’d apply the same rule in similar cases.',
    },
  },
  {
    code: 'MAC',
    ru: {
      title: 'Выбор подхода',
      scale: 'Стратегичность',
      possibility: 'Возможно, вы заранее продумываете несколько вариантов, а коллеги видят только итоговое решение.',
      action: 'Покажите, что выигрывает команда и чем придётся поступиться. Оставьте время на возражения.',
      phrase: 'Мы можем сэкономить день, если отложим отчёт. Кому он нужен уже сегодня?',
    },
    en: {
      title: 'Choosing an approach',
      scale: 'Strategic thinking',
      possibility: 'You may consider several options while colleagues see only your final choice.',
      action: 'Share the benefit and the trade-off. Leave room for objections.',
      phrase: 'We can save a day by deferring the report. Does anyone need it today?',
    },
  },
]

interface WorkProfile {
  scores?: Partial<Record<PersonalityTypeCode, number>>
  relevantCounts?: Partial<Record<PersonalityTypeCode, number>> | null
  confidence?: Partial<Record<PersonalityTypeCode, ScaleConfidence>> | null
  locale: Locale
}

// Порог выбирает примеры для обсуждения, а не классифицирует человека.
const suggestionScore = 200 / 3

export function buildWorkSuggestions({ scores, relevantCounts, confidence, locale }: WorkProfile) {
  if (!scores || !relevantCounts) { return [] }

  return situations.flatMap(({ code, [locale]: copy }) => {
    const scale = getProfileScale(code, scores, relevantCounts, confidence)
    const { score, answered } = scale
    if (
      score === null || score < suggestionScore
      || answered === null || !Number.isSafeInteger(answered) || !canInterpretProfileScale(scale)
    ) { return [] }

    // В банке 4 для INA всего девять пунктов. Явно отмечаем ограниченное покрытие.
    const preliminary = answered < CONFIDENCE_THRESHOLDS.moderate || scale.confidence === 'low'
    if (preliminary && code !== 'INA') { return [] }
    return [{ code, score, answered, preliminary, ...copy }]
  })
}
