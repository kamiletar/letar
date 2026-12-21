import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import styles from './entry.module.css'

export function HomeReading() {
  const t = useTranslations('home')
  const methodology = useTranslations('methodology')
  const profile = useTranslations('profileSections')

  return (
    <section className={styles.column}>
      <h2 className="hz-chapter">{t('report')}</h2>
      <p className="hz-copy">{t('result')}</p>
      <p className="hz-copy">{t('use')}</p>
      <h2 className="hz-title">{t('readingTitle')}</h2>
      <p className="hz-note">{t('reading', { noData: profile('noData') })}</p>
      <div className={`hz-row ${styles.links}`}>
        <Link className="hz-link" href="/methodology">{methodology('title')}</Link>
        <Link className="hz-link" href="/for-professionals">{methodology('professional')}</Link>
      </div>
    </section>
  )
}
