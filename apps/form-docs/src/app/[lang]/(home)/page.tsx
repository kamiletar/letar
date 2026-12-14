import { HomeInstall } from '@/components/home-install'
import { HomeScenarioNavigation } from '@/components/scenario-navigation'
import { WorkshopPreview } from '@/components/workshop-preview'
import type { Metadata } from 'next'
import Link from 'next/link'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  return {
    title: lang === 'ru' ? 'Формы для React, Vue и Angular' : 'Forms for React, Vue and Angular',
    description: lang === 'ru'
      ? 'Выберите адаптер TanStack Form для React, Vue или Angular. Установите пакет и попробуйте поля в интерактивных примерах.'
      : 'Choose a TanStack Form adapter for React, Vue or Angular. Install the package and try the fields in interactive examples.',
    alternates: { canonical: `/${lang}`, languages: { en: '/en', ru: '/ru' } },
  }
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const isRu = lang === 'ru'

  return (
    <main className="mx-auto w-full max-w-[1180px] px-5 pb-16 sm:px-8">
      <div className="grid items-start gap-8 py-9 lg:grid-cols-[1.13fr_1fr] lg:gap-16 lg:py-16">
        <section className="min-w-0">
          <p className="mb-4 text-sm font-semibold tracking-wide text-fd-primary">TanStack Form · Zod 4</p>
          <h1 className="max-w-[17ch] text-[clamp(2rem,4.6vw,4rem)] font-bold leading-[1.06] tracking-[-0.045em]">
            {isRu ? 'Одна схема для полей и проверок' : 'One schema for fields and validation'}
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-fd-muted-foreground">
            {isRu
              ? 'Выберите стек, скопируйте команду и откройте пример для своего проекта.'
              : 'Choose your stack, copy the install command and open a working example for your project.'}
          </p>
          <a
            className="mt-4 inline-block font-medium text-fd-primary underline underline-offset-4 lg:hidden"
            href="#workshop"
          >
            {isRu ? 'Попробовать форму ниже' : 'Try the form below'} ↓
          </a>
          <HomeInstall lang={isRu ? 'ru' : 'en'} />
        </section>
        <WorkshopPreview lang={isRu ? 'ru' : 'en'} />
      </div>
      <nav
        aria-label={isRu ? 'Примеры и исходники' : 'Examples and source'}
        className="flex flex-wrap gap-x-7 gap-y-4 border-t border-fd-border py-6 text-sm font-medium text-fd-primary underline-offset-4 [&_a:hover]:underline"
      >
        <Link href={`/${lang}/docs/fields#examples`}>
          {isRu ? 'Сравнить примеры по стеку' : 'Compare examples by stack'}
        </Link>
        <Link href={`/demo/fields-all?lang=${lang}`} data-umami-event="docs-demo">
          {isRu ? 'Попробовать поля' : 'Try the fields'}
        </Link>
        <a data-umami-event="docs-github" href="https://github.com/kamiletar/letar/tree/main/libs/forms">GitHub ↗</a>
      </nav>
      <HomeScenarioNavigation locale={isRu ? 'ru' : 'en'} />
    </main>
  )
}
