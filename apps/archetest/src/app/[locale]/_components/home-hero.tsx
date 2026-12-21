import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { LuArrowRight } from 'react-icons/lu'
import type { HomeProgress } from '../_lib/home-progress'
import { ExamplePreview } from './example-preview'
import { HomeEntry } from './home-entry'
import { HomeReading } from './home-reading'

export function HomeHero({ data }: { data: HomeProgress }) {
  const t = useTranslations('home')

  return (
    <HomeEntry data={data}>
      <div className="hz-spread">
        <HomeReading />
        <div>
          <ExamplePreview />
          <Link className="hz-link" href="/example">
            {t('explore')} <LuArrowRight aria-hidden />
          </Link>
        </div>
      </div>
    </HomeEntry>
  )
}
