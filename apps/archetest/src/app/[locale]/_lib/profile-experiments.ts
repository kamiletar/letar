import type { Locale } from '@/i18n/routing'
import type { ProfileInsight } from './profile-insights'

export const experiments: Record<
  Locale,
  Record<ProfileInsight['id'], { effort: string; skill: string; environment: string; benefit: string; stop: string }>
> = {
  ru: {
    solitude: {
      effort: 'После переключения бывает легко продолжить, а бывает, что приходится заново собирать мысль.',
      skill: 'Перед перерывом отметьте место, с которого продолжите.',
      environment: 'Перед работой договоритесь, что несрочные вопросы подождут до перерыва.',
      benefit: 'После перерыва проще продолжить с того же места.',
      stop: 'Если новый порядок мешает, вернитесь к привычному.',
    },
    pause: {
      effort: 'Даже короткий ответ может потребовать долгого поиска слов, а иногда нужные слова приходят сразу.',
      skill: 'Если слова не находятся, договоритесь о паузе до конкретного времени.',
      environment: 'В начале разговора предложите дать ответ письменно к оговорённому сроку.',
      benefit: 'Вы возвращаетесь в оговорённый срок, даже если ответ ещё не готов.',
      stop: 'Если продолжать тяжело, в оговорённый срок скажите, что хотите закончить разговор.',
    },
    choice: {
      effort: 'Ожидание ответа может почти не отвлекать, а может снова и снова возвращать вас к выбору.',
      skill: 'Предложив вариант, обозначьте, до какого времени удобно ждать и что можно отказаться.',
      environment: 'Перед обсуждением предложите обменяться вариантами письменно и выбрать время для ответа.',
      benefit: 'К оговорённому сроку можно спокойно согласиться, отказаться или предложить своё.',
      stop: 'Если договорённость давит, предложите снять вопрос с обсуждения.',
    },
  },
  en: {
    solitude: {
      effort: 'After switching tasks, you may pick up easily or need to piece your thoughts together again.',
      skill: 'Before a break, mark where you want to pick up.',
      environment: 'Before starting work, agree to save non-urgent questions for the break.',
      benefit: 'It is easier to pick up where you left off.',
      stop: 'If the change gets in the way, go back to your usual routine.',
    },
    pause: {
      effort: 'The words may come straight away, or even a short reply may take time to put together.',
      skill: 'If the words are hard to find, agree on a time to come back to the conversation.',
      environment: 'At the start, offer to reply in writing by an agreed time.',
      benefit: 'You check in at the agreed time, even if your reply is not ready yet.',
      stop: 'If continuing feels hard, check in at the agreed time and say you would like to end the conversation.',
    },
    choice: {
      effort: 'Waiting for a reply may barely distract you, or you may find yourself coming back to the decision.',
      skill: 'When you offer an option, say how long you can wait and that it is fine to decline.',
      environment: 'Before discussing a decision, suggest sharing options in writing and agreeing when to reply.',
      benefit: 'By the agreed time, either person can accept, decline or suggest another option.',
      stop: 'If the arrangement adds pressure, suggest dropping the discussion.',
    },
  },
}
