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
    <main className="flex flex-1 flex-col items-center justify-center px-4 text-center">
      <h1 className="mb-4 text-4xl font-bold md:text-5xl">@letar/forms</h1>
      <p className="mb-8 max-w-xl text-lg text-fd-muted-foreground">
        {isRu
          ? 'Формы для React, Vue и Angular на базе TanStack Form.'
          : 'Forms for React, Vue and Angular powered by TanStack Form.'}
        <br />
        {isRu
          ? 'Выберите адаптер и попробуйте поля в браузере.'
          : 'Choose an adapter and try the fields in your browser.'}
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link
          href={`/${lang}/docs/installation`}
          data-umami-event="docs-install"
          className="rounded-lg bg-fd-primary px-6 py-3 font-medium text-fd-primary-foreground transition-colors hover:bg-fd-primary/90"
        >
          {isRu ? 'Установка' : 'Installation'}
        </Link>
        <Link
          href={`/demo/fields-all?lang=${lang}`}
          data-umami-event="docs-demo"
          className="rounded-lg border border-fd-border px-6 py-3 font-medium transition-colors hover:bg-fd-accent"
        >
          {isRu ? 'Попробовать поля' : 'Try the fields'}
        </Link>
        <Link
          data-umami-event="docs-github"
          href="https://github.com/kamiletar/letar/tree/main/libs/forms"
          className="rounded-lg border border-fd-border px-6 py-3 font-medium transition-colors hover:bg-fd-accent"
        >
          GitHub
        </Link>
      </div>
      <div className="mt-16 grid max-w-3xl gap-6 text-left md:grid-cols-3">
        <FeatureCard
          title={isRu ? '40+ типов полей' : '40+ Field Types'}
          description={isRu
            ? 'String, Number, Select, Date, Phone, FileUpload, RichText и многое другое.'
            : 'String, Number, Select, Date, Phone, FileUpload, RichText, and many more.'}
        />
        <FeatureCard
          title={isRu ? 'Схема = логика' : 'Schema-Driven'}
          description={isRu
            ? 'Валидация и UI метаданные в Zod схеме. JSX содержит только вёрстку.'
            : 'Define validation and UI metadata in Zod schema. JSX stays clean.'}
        />
        <FeatureCard
          title={isRu ? 'Всё включено' : 'Batteries Included'}
          description={isRu
            ? 'Мультистеп формы, условные поля, оффлайн режим, i18n, drag & drop.'
            : 'Multi-step forms, conditional fields, offline mode, i18n, drag & drop.'}
        />
      </div>
      <Link className="mt-5 text-fd-primary underline" href={`/${lang}/docs/fields#examples`}>
        {isRu ? 'Сравнить примеры по стеку' : 'Compare examples by stack'}
      </Link>
      <WorkshopPreview lang={isRu ? 'ru' : 'en'} />
    </main>
  )
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-lg border border-fd-border p-6">
      <h3 className="mb-2 font-semibold">{title}</h3>
      <p className="text-sm text-fd-muted-foreground">{description}</p>
    </div>
  )
}
