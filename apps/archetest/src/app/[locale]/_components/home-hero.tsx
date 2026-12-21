import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { getScaleName } from '../_data/personality-types'
import type { HomeProgress } from '../_lib/home-progress'
import { BankProgressSummary } from './bank-progress-summary'
import { ExamplePreview } from './example-preview'
import { HomeEntry } from './home-entry'
import { HomeReading } from './home-reading'
import { HomeSituations } from './home-situations'

export function HomeHero({ data }: { data: HomeProgress }) {
  const { owner, ...progress } = data
  const t = useTranslations('home')
  const format = useFormatter()
  const locale = useLocale()
  const ownerSummary = owner && {
    name: owner.name,
    observation: owner.trait && t('observation', {
      scale: getScaleName(owner.trait.code, { audience: 'user' }, locale === 'ru'),
      count: owner.trait.answered,
    }),
    latest: owner.latest && t('latestPortion', {
      date: format.dateTime(new Date(owner.latest.date), { dateStyle: 'medium', timeZone: 'UTC' }),
      count: owner.latest.answered,
    }),
    scoringNotice: owner.scoringNotice.length > 0,
  }

  return (
    <HomeEntry
      data={progress}
      owner={ownerSummary}
      progressSummary={data.progress && <BankProgressSummary progress={data.progress} />}
      situations={(!data.userId || !data.progress?.sessionsCount) && <HomeSituations />}
    >
      <div className="hz-spread">
        <HomeReading />
        <ExamplePreview />
      </div>
    </HomeEntry>
  )
}
