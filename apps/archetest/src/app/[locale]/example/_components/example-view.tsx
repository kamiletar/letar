import { Link } from '@/i18n/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { ResultCover } from '../../_components/result-cover'
import { TraitPair } from '../../_components/trait-pair'
import { TraitReview } from '../../_components/trait-review'
import { EXAMPLE_PROFILE } from '../../_data/example-profile'
import { getScaleName } from '../../_data/personality-types'
import { formatProfilePercent, getLeadingCharacterTraits, getProfileScale } from '../../_lib/profile-sections'
import { buildResultReport } from '../../_lib/result-report'

// Только вымышленный пример. Три учебные шкалы в карте и расшифровках берём из одного источника.
const sample = Object.fromEntries(EXAMPLE_PROFILE.flatMap(({ code, score }) => score === null ? [] : [[code, score]]))
const coverage = Object.fromEntries(EXAMPLE_PROFILE.map(({ code, answers }) => [code, answers]))
const scores = {
  ...sample,
  OBC: 72,
  SZD: 41,
  SZT: 27,
  ANT: 17,
  BOR: 23,
  HIS: 32,
  NAR: 42,
  AVD: 38,
  DEP: 21,
  BAR: 23,
  PAG: 36,
  DPR: 13,
  MAC: 39,
  HUM: 84,
  KAN: 73,
  FAI: 58,
  SAD: 12,
  MAS: 24,
  ASD: 34,
  DIR: 63,
  ALX: 24,
  AAX: 38,
  AAV: 42,
  HON: 78,
}
const counts = { ...Object.fromEntries(Object.keys(scores).map((code) => [code, 12])), ...coverage, OBC: 25 }
const traits = getLeadingCharacterTraits({ ...sample, OBC: scores.OBC }, counts)
export function ExampleView() {
  const locale = useLocale()
  const t = useTranslations('example')
  const history = useTranslations('history')
  const profile = useTranslations('profileSections')
  const data = buildResultReport({ scores, relevantCounts: counts, locale }).map((
    { code, label, score, answered },
  ) => ({
    type: code,
    label,
    value: score,
    answered,
  }))
  return (
    <main className="result-page">
      <ResultCover source="example" />
      <TraitReview
        {...traits}
        demo
        charts={{
          radar: { data, title: locale === 'ru' ? 'Анна' : 'Anna', color: 'var(--hz-self)', showCoverage: true },
          scores,
          relevantCounts: counts,
        }}
      />
      <div data-horizon="chapter">
        <div className="hz-wrap result-example">
          <TraitPair first="OBC" second="PAR" />
          <Link className="hz-button" href="/test" prefetch={false}>{t('test')}</Link>
          <h2 className="hz-chapter">{t('numbers')}</h2>
          {EXAMPLE_PROFILE.map(({ code }, index) => {
            const { score, answered } = getProfileScale(code, scores, counts)
            return (
              <details key={code} open={index === 0}>
                <summary>
                  <strong>{getScaleName(code, { audience: 'user' }, locale === 'ru')}</strong>
                  {' · '}
                  {score === null ? profile('noData') : formatProfilePercent(score, locale)}
                  {' · '}
                  {history('answers', { count: answered ?? 0 })}
                </summary>
                <p className="hz-copy">{t(code, { count: answered ?? 0 })}</p>
              </details>
            )
          })}
          <div className="hz-row">
            <Link className="hz-button" href="/test" prefetch={false}>{t('personal')}</Link>
            <Link className="hz-link" href="/">{t('home')}</Link>
            <Link className="hz-link" href="/for-professionals#report-example">{t('professional')}</Link>
          </div>
        </div>
      </div>
    </main>
  )
}
