import { setRequestLocale } from 'next-intl/server'
import { Together } from './together'
import './together.css'

type Props = { params: Promise<{ locale: string }> }
export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  return { title: locale === 'ru' ? 'Контакты' : 'Contacts', robots: { index: false, follow: false } }
}
export default async function TogetherPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <main className="hz-wrap together">
      <Together />
    </main>
  )
}
