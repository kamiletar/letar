import { useTranslations } from 'next-intl'
import { LuArrowDown } from 'react-icons/lu'
import { formatProfilePercent } from '../_lib/profile-sections'
import { buildWorkSuggestions } from '../_lib/work-with-me'

const anchor = 'work-with-me'
const titles = { ru: 'Как со мной работать', en: 'How to work with me' }

type WorkWithMeProps = Parameters<typeof buildWorkSuggestions>[0]

export function WorkWithMeLink({ locale }: Pick<WorkWithMeProps, 'locale'>) {
  return (
    <a className="hz-link" href={`#${anchor}`} data-print-hide="">
      {titles[locale]} <LuArrowDown aria-hidden />
    </a>
  )
}

export function WorkWithMe(
  { source, ...profile }: WorkWithMeProps & { source: 'session' | 'cumulative' },
) {
  const t = useTranslations('profileSections')
  const locale = profile.locale
  const ru = locale === 'ru'
  const fromSession = source === 'session'
  const suggestions = buildWorkSuggestions(profile)
  const intro = ru
    ? (fromSession ? 'По ответам этой порции.' : 'По накопленным ответам.')
    : (fromSession ? 'Based on your answers in this batch.' : 'Based on your cumulative answers.')

  return (
    <section className="result-paper" data-horizon="chapter" aria-labelledby={anchor} data-print-hide="">
      <div className="hz-wrap">
        <h2 id={anchor} className="hz-chapter" tabIndex={-1}>{titles[locale]}</h2>
        <p className="hz-copy">
          {intro} {suggestions.length > 0
            ? (ru
              ? 'Примерьте эти предположения к своим рабочим ситуациям и обсудите с коллегами то, что вам подходит.'
              : 'See which ideas fit your experience and discuss those with your colleagues.')
            : (ru
              ? 'Пока недостаточно оснований для персональных подсказок по рабочим ситуациям.'
              : 'There isn’t enough evidence yet to suggest work arrangements for you.')}
        </p>
        {suggestions.length > 0 && (
          <ul className="work-suggestions" role="list">
            {suggestions.map(({ code, score, answered, preliminary, scale, title, possibility, action, phrase }) => (
              <li className="hz-panel" key={code}>
                <h3 className="hz-title">{title}</h3>
                <p className="hz-note">
                  {preliminary && (ru ? 'Предварительно · ' : 'Preliminary · ')}
                  {scale} ({code}) · {formatProfilePercent(score, locale)} · {t('answered', { count: answered })}
                </p>
                <p className="hz-copy">{possibility}</p>
                <p className="hz-copy">{action}</p>
                <div className="hz-voice hz-self">
                  <p>{ru ? 'Можно сказать так' : 'You could say'}</p>
                  <blockquote className="hz-quote">{phrase}</blockquote>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
