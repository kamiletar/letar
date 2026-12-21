import type { Locale } from '@/i18n/routing'
import { formatArchetypeName, getPersonalityType, type PersonalityTypeCode } from '../_data/personality-types'
import type { GuideProfile } from '../_lib/guide-profile'
import { SCENE_COPY } from '../_lib/guide-scenes-copy'
import { experiments } from '../_lib/profile-experiments'
import { buildProfileInsights, type ProfileInsight } from '../_lib/profile-insights'
import { formatProfilePercent } from '../_lib/profile-sections'
import { GuideDraft } from './guide-draft'
import { insightConversation, PartnerExample } from './insight-conversation'

export const insightCopy = {
  ru: {
    solitude: {
      title: 'Сначала тишина, потом хочется поделиться',
      story:
        'В одиночестве бывает легче закончить замысел. А когда всё получилось, может вдруг захотеться позвать кого-то и показать находку, пока впечатление свежо.',
      detail: 'Если идей сразу несколько, можно записать их и предложить начать с одной, когда собеседник освободится.',
    },
    pause: {
      title: 'Хочу ответить, но пока не нахожу слов',
      story:
        'Иногда хочется продолжить разговор, но трудно назвать своё чувство. Если к этому добавляется опасение услышать резкую оценку, начать снова бывает особенно сложно.',
    },
    choice: {
      title: 'У меня есть план. А как бы вы поступили?',
      story:
        'Можно заранее продумать убедительные доводы и при этом искренне хотеть, чтобы другой человек выбрал сам. Если первым прозвучит готовый план, для его идеи может остаться мало места.',
    },
  },
  en: {
    solitude: {
      title: 'First some quiet, then a story to share',
      story:
        'Time alone can help you finish an idea. Once it comes together, you may suddenly want to show someone while the discovery still feels fresh.',
      detail:
        'If several ideas come at once, you could jot them down and pick one to share when the other person is free.',
    },
    pause: {
      title: 'I want to answer, but the words aren’t there yet',
      story:
        'You may want to keep talking while you’re still finding a name for a feeling. If you also worry about a sharp response, starting again can be especially hard.',
    },
    choice: {
      title: 'I have a plan. What would you do?',
      story:
        'You can prepare a persuasive case and still want someone to choose freely. Presenting the whole plan first may leave little room for their idea.',
    },
  },
}

export const contributions: Record<Locale, Partial<Record<PersonalityTypeCode, string>>> = {
  ru: {
    SZD: 'Время наедине может быть ценно само по себе.',
    HYI: 'Новая мысль может побуждать сразу что-то сделать. Поделиться ею — лишь один из вариантов.',
    INA: 'При смене темы бывает трудно удержать прежнюю мысль.',
    AVD: 'Ожидание критики может мешать сделать первый шаг.',
    ALX: 'Чтобы распознать чувство и назвать его, иногда нужно время.',
    MAC: 'Собеседнику можно заранее подобрать доводы в пользу своего варианта.',
    KAN: 'Может быть важно оставить человеку возможность выбрать иначе.',
  },
  en: {
    SZD: 'Time alone may be valuable in its own right.',
    HYI: 'An idea may prompt an urge to act right away. Sharing it is one possibility.',
    INA: 'A change of subject can make it harder to hold on to a thought.',
    AVD: 'Expecting criticism can make it harder to take the first step.',
    ALX: 'Recognising and naming a feeling can take time.',
    MAC: 'You might prepare arguments for your preferred option in advance.',
    KAN: 'You may value leaving room for the other person to choose differently.',
  },
}

function Basis({ insight, date, lang }: { insight: ProfileInsight; date: string | null; lang: Locale }) {
  const ru = lang === 'ru'
  const stamp = date ? Date.parse(date) : NaN
  return (
    <details className="insight-basis">
      <summary>{ru ? 'Почему так?' : 'Why this suggestion?'}</summary>
      <p className="hz-note">
        {Number.isFinite(stamp) && (
          <time dateTime={date ?? undefined}>
            {new Date(stamp).toLocaleDateString(ru ? 'ru-RU' : 'en-GB', { dateStyle: 'long' })} ·
          </time>
        )}
        {ru
          ? 'Ответы подсказывают возможную ситуацию. Узнать, была ли она у вас, по баллам нельзя.'
          : 'These answers suggest a possibility. Scores cannot tell us if this happened to you.'}
      </p>
      {insight.basis.map(({ code, fact, role }) => {
        const type = getPersonalityType(code)
        if (!type || !fact || fact.score === null) { return null }
        const triad = role === 'light-triad'
          ? (ru ? 'Светлая триада' : 'Light triad')
          : role === 'dark-triad'
          ? (ru ? 'Тёмная триада' : 'Dark triad')
          : null
        return (
          <div key={code}>
            <p className="hz-note">
              {triad && triad + ' · '}
              {formatArchetypeName(type, ru)} · {code} · {formatProfilePercent(fact.score, lang)} ·{' '}
              {ru ? 'ответов' : 'answers'} {fact.answered}
            </p>
            <p>{contributions[lang][code]}</p>
          </div>
        )
      })}
    </details>
  )
}

function Practice({ lang, id }: { lang: Locale; id: ProfileInsight['id'] }) {
  const ru = lang === 'ru'
  const action = experiments[lang][id]
  return (
    <details className="insight-extra">
      <summary>{ru ? 'Что можно попробовать' : 'What to try'}</summary>
      <p>{action.effort}</p>
      <p className="hz-note">{ru ? 'Можно выбрать что-то одно.' : 'One option is enough.'}</p>
      <div className="guide-balance">
        <div>
          <strong>{ru ? 'Попробовать самому' : 'Try a skill'}</strong>
          <p>{action.skill}</p>
        </div>
        <div>
          <strong>{ru ? 'Изменить условия' : 'Change the setting'}</strong>
          <p>{action.environment}</p>
        </div>
      </div>
      <p>
        <strong>{ru ? 'Признак пользы' : 'What to look for'}</strong> · {action.benefit}
      </p>
      <p className="hz-note">{action.stop}</p>
    </details>
  )
}

export function ProfileInsights(
  { profile, hidden, lang, onUse }: {
    profile: GuideProfile
    hidden: readonly string[]
    lang: Locale
    onUse?: (topic: string, text: string) => void
  },
) {
  const insights = buildProfileInsights(profile, hidden)
  if (!insights.length) { return null }
  const ru = lang === 'ru'
  return (
    <section className="profile-insights" data-print-hide="" aria-label={ru ? 'Сочетания черт' : 'Traits together'}>
      <h3 className="hz-kicker">{ru ? 'Как черты сочетаются' : 'How traits work together'}</h3>
      {insights.map((insight, index) => {
        const { id, topic, basis, tentative } = insight
        const scene = insightCopy[lang][id]
        const conversation = insightConversation(lang, id)
        const own = profile.authorWords.some((word) =>
          word.topic === topic && word.audience === 'self' && word.text.trim()
        )
        return (
          <details key={JSON.stringify([index, id, basis, profile.provenance])} data-insight={id} open={index === 0}>
            <summary className="hz-title">{scene.title}</summary>
            <div className="insight-content">
              {tentative && (
                <p className="hz-note">
                  {ru
                    ? 'Предварительный пример. По короткой шкале есть все 9 из 9 ответов. Повторять тест ради неё не нужно.'
                    : 'Tentative example. All 9 of 9 items on the short scale are complete. No need to retake the test for it.'}
                </p>
              )}
              <p>{scene.story}</p>
              {basis.some((axis) =>
                axis.code === 'INA'
              ) && <p>{insightCopy[lang].solitude.detail}</p>}
              <p>{conversation.reading}</p>
              <blockquote>
                <strong>{ru ? 'Как уточнить' : 'How to check'}</strong>
                <p>{conversation.check}</p>
              </blockquote>
              <div className="insight-options">
                <Practice lang={lang} id={id} />
                <PartnerExample lang={lang} id={id} />
                <Basis insight={insight} lang={lang} date={profile.provenance.date} />
              </div>
              {onUse && !own && (
                <GuideDraft
                  ru={ru}
                  label={ru ? 'В мою инструкцию' : 'Use in my guide'}
                  chapter={SCENE_COPY[lang][topic].title}
                  apply={(text) => onUse(topic, text)}
                  initial={conversation.phrase}
                />
              )}
              <a href={'#guide-' + topic} className="hz-link">
                {ru ? 'К главе' : 'Go to chapter'} · {SCENE_COPY[lang][topic].title}
              </a>
            </div>
          </details>
        )
      })}
    </section>
  )
}
