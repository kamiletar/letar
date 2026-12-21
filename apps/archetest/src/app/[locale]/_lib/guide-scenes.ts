import type { Locale } from '@/i18n/routing'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { type GuideAuthorWords, type GuideAxis, type GuideProfile, hasPersonalSuggestion } from './guide-profile'
import { AXIS_COPY, TENTATIVE_COPY } from './guide-scenes-axis-copy'
import { SCENE_COPY } from './guide-scenes-copy'
import { GUIDE_TOPICS, type GuideTopic } from './guide-topics'
import { CHOICE_INSIGHT, hasDetailedGuideBasis, PAUSE_INSIGHT, SOLITUDE_INSIGHT } from './profile-insights'

export interface GuideScene {
  id: string
  codes: PersonalityTypeCode[]
  title: string
  observation: string
  observationParts?: readonly string[]
  strength: string
  risk: string
  action: string
  actionParts?: readonly string[]
  request: string
  reply: string
  authorText?: string
}

interface JointAction {
  codes: readonly PersonalityTypeCode[]
  ru: string
  en: string
}

// Порядок задаёт приоритет более конкретной сцены. Каждая ось меняет действие только один раз.
const jointActions: JointAction[] = [
  {
    codes: [...SOLITUDE_INSIGHT.codes, SOLITUDE_INSIGHT.refinement],
    ru:
      'Если после тишины мне захочется сразу обсудить несколько мыслей, я могу спросить, удобно ли сейчас, записать их и предложить начать с одной.',
    en:
      'If after some quiet I want to discuss several thoughts at once, I can check whether now works, jot them down and suggest starting with one.',
  },
  {
    codes: ['SZD', 'INA'],
    ru:
      'Когда после времени наедине я вернусь в беседу, могу попросить напомнить, на чём мы остановились, и записать следующий шаг.',
    en: 'When I rejoin a conversation after time alone, I can ask where we left off and jot down the next step.',
  },
  {
    codes: SOLITUDE_INSIGHT.codes,
    ru:
      'Если после тихого вечера мысль покажется срочной, я могу записать её, спросить, есть ли у тебя минутка, и принять «позже».',
    en:
      'If a thought feels urgent after a quiet evening, I can note it down, ask whether you have a minute and accept “later”.',
  },
  {
    codes: ['ASD', 'INA'],
    ru: 'Я могу попросить тему встречи заранее и в той же заметке записать решения по её итогам.',
    en: 'I can ask for the topic before we meet and use the same note to record what we decide.',
  },
  {
    codes: ['HIS', 'SZT'],
    ru:
      'Когда захочется показать необычную связь, я могу спросить, удобно ли тебе сейчас, показать один пример и дать тебе рассказать, что видишь ты.',
    en:
      'When I want to share an unexpected connection, I can ask if now works, show one example and give you room to tell me what you see.',
  },
  {
    codes: PAUSE_INSIGHT.codes,
    ru:
      'Если я пока не понимаю, что меня задело, я могу сказать об этом прямо и предложить время, когда сам выйду на связь. Даже если ясности ещё нет, я могу написать в этот срок.',
    en:
      'If I don’t yet know what hurt me, I can say so and suggest a time when I’ll check in. I can keep that promise even if I still need time to work it out.',
  },
  {
    codes: ['PAR', 'OBC'],
    ru:
      'Я могу один раз сверить спорную деталь с тем, кто предложил решение, и записать, какая проверка нас обоих устроит.',
    en:
      'I can check a disputed detail with the person who proposed the decision and record what would count as enough checking for us both.',
  },
  {
    codes: ['PAG', 'DIR'],
    ru:
      'Даже если мне нравится прямота, начать возражение бывает непросто. Я могу записать одно несогласие и предложить обсудить именно его.',
    en:
      'Even if I appreciate directness, raising an objection can take effort. I can write down one disagreement and suggest talking about that point.',
  },
  {
    codes: CHOICE_INSIGHT.codes,
    ru:
      'До того как приводить доводы, я могу сказать, какого исхода сам хочу, и спросить, что бы ты выбрал без моего предложения.',
    en: 'Before making my case, I can say which outcome I want and ask what you would choose without my proposal.',
  },
  {
    codes: ['MAC', 'HUM'],
    ru:
      'Когда я предлагаю помочь, я могу объяснить и собственный интерес, а затем спросить, какая помощь действительно тебе пригодится.',
    en: 'When I offer help, I can explain my own interest and then ask what would actually be useful to you.',
  },
  {
    codes: ['KAN', 'FAI'],
    ru:
      'Если я готов начать с доверия, я могу предложить маленькое совместное дело и оставить тебе выбор, пробовать ли его. Если договорённость сорвётся, я могу спросить, что стоит изменить перед новой попыткой.',
    en:
      'If I’m willing to start with trust, I can suggest one small thing to try and leave you the choice of taking part. If the agreement falls through, I can ask what needs to change before we try again.',
  },
  {
    codes: ['NAR', 'HON'],
    ru:
      'Когда мы показываем общий результат, я могу назвать, что сделал каждый из нас, и дать тебе поправить моё описание.',
    en: 'When we share a result, I can name what each of us did and let you correct my account.',
  },
  {
    codes: ['MAS', 'DEP'],
    ru:
      'Если мне нужна поддержка, я могу попросить её прямо, не предлагая взамен больше помощи, чем мне сейчас по силам.',
    en: 'If I need support, I can ask for it directly without offering more help in return than I can manage.',
  },
]

function actionsFor(axes: GuideAxis[], lang: Locale) {
  const remaining = new Set(axes.map(({ code }) => code))
  const actions: string[] = []
  for (const joint of jointActions) {
    if (joint.codes.every((code) => remaining.has(code))) {
      actions.push(joint[lang])
      for (const code of joint.codes) { remaining.delete(code) }
    }
  }
  for (const code of remaining) { actions.push(AXIS_COPY[lang][code].action) }
  return actions
}

/** Слова берутся только из редакции выбранного адресата. Более новая пустая редакция снимает прежнюю фразу. */
function wordsFor(words: readonly GuideAuthorWords[], topic: GuideTopic, audience: GuideAuthorWords['audience']) {
  let latest: GuideAuthorWords | undefined
  for (const entry of words) {
    if (entry.topic === topic && entry.audience === audience && (!latest || entry.revision >= latest.revision)) {
      latest = entry
    }
  }
  return latest?.text.trim() ? latest.text : undefined
}

export function buildGuideScenes(
  profile: GuideProfile,
  lang: Locale,
  audience: GuideAuthorWords['audience'],
): GuideScene[] {
  const scenes: GuideScene[] = []
  const available = profile.axes.filter((axis) =>
    audience === 'self' ? hasPersonalSuggestion(axis) : axis.hypothesis && axis.scope === 'general'
  )
  const solitude = available.find((axis) => axis.code === 'SZD')
  for (const id of Object.keys(GUIDE_TOPICS) as GuideTopic[]) {
    if ((id === 'period' || id === 'relationship') && audience !== 'self') { continue }
    const axes = available.filter(({ code }) => GUIDE_TOPICS[id]!.includes(code))
    const authorText = wordsFor(profile.authorWords, id, audience)
    if (!axes.length && !authorText) { continue }
    const copy = SCENE_COPY[lang][id]
    // В личной записи без оснований остаются только собственные слова и название темы.
    if (!axes.length) {
      scenes.push({
        id,
        title: copy.title,
        codes: [],
        observation: '',
        strength: '',
        risk: '',
        action: '',
        request: '',
        reply: '',
        authorText,
      })
      continue
    }
    const observations = axes.map((axis) =>
      hasDetailedGuideBasis(axis) ? AXIS_COPY[lang][axis.code].observation : TENTATIVE_COPY[lang][axis.code]
    )
    if (
      id === 'conversation' && solitude
      && axes.some((axis) => axis.code === 'INA' || axis.code === 'HYI')
    ) {
      axes.push(solitude)
      observations.push(
        lang === 'ru'
          ? 'Если после времени наедине мне захочется поговорить, обе мои просьбы могут быть искренними.'
          : 'If I feel like talking after some time alone, I can have meant both requests.',
      )
    }
    const actions = actionsFor(axes, lang)
    scenes.push({
      id,
      title: copy.title,
      codes: axes.map(({ code }) => code),
      observation: observations.join(' '),
      observationParts: observations,
      strength: copy.strength,
      risk: copy.risk,
      action: actions.join(' '),
      actionParts: actions,
      request: copy[audience] ?? copy.self,
      reply: copy.reply,
      ...(authorText ? { authorText } : {}),
    })
  }
  return scenes
}
