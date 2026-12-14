'use client'

import { type AdapterKey } from '@/lib/adapter-install'
import { adapterUrl, isAdapterKey } from '@/lib/adapter-selection'
import { useSearchParams } from 'next/navigation'
import { type MouseEvent, Suspense } from 'react'
import { useSkin } from './skin/skin-context'

type Locale = 'ru' | 'en'

const recipes = [
  {
    path: 'quick-start',
    anchor: 'vue-composition',
    title: { ru: 'Разбить Vue-форму на компоненты', en: 'Split a Vue form into components' },
    stack: 'Vue · TanStack Form',
  },
  {
    path: 'guides/multi-step',
    anchor: 'validate-current-step',
    title: { ru: 'Проверить текущий шаг', en: 'Validate the current step' },
    stack: 'React · Chakra UI',
  },
  {
    path: 'guides/server-errors',
    anchor: 'retry-after-failure',
    title: { ru: 'Повторить после сбоя', en: 'Retry after a failure' },
    stack: 'React · Chakra UI',
  },
] as const

const showcase = [
  { route: 'recipes', title: { ru: 'Галерея рецептов', en: 'Recipe gallery' } },
  { route: 'all-fields', title: { ru: 'Каталог полей', en: 'Field catalog' } },
  { route: 'debug-values', title: { ru: 'Отладчик формы', en: 'Form debugger' } },
  { route: 'server-errors', title: { ru: 'Повтор отправки', en: 'Submission retry' } },
  { route: 'offline', title: { ru: 'Очередь отправки', en: 'Submission queue' } },
  { route: 'persistence', title: { ru: 'Восстановление черновика', en: 'Draft recovery' } },
] as const

const originStackParam = 'fromStack'
const scenarioAnchor = 'form-scenarios'

export function HomeScenarioNavigation({ locale }: { locale: Locale }) {
  const { adapter } = useSkin()
  const ru = locale === 'ru'

  function rememberHomeStack(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
    ) { return }
    // В истории остаётся исходный стек, даже если на главной он пришёл из localStorage.
    const url = adapterUrl(window.location.href, adapter)
    window.history.replaceState(null, '', url)
  }

  function recipeHref(recipe: (typeof recipes)[number]) {
    const params = new URLSearchParams({ [originStackParam]: adapter })
    if (recipe.path === 'quick-start') {
      params.set('variant', adapter === 'vue-shadcn' ? adapter : 'vue-headless')
    }
    return `/${locale}/docs/${recipe.path}?${params}#${recipe.anchor}`
  }

  return (
    <section
      id={scenarioAnchor}
      aria-labelledby="form-scenarios-title"
      className="space-y-5 border-t border-fd-border py-8"
    >
      <h2 id="form-scenarios-title" className="text-xl font-semibold">
        {ru ? 'Практические сценарии' : 'Practical scenarios'}
      </h2>
      <ul className="grid gap-3 md:grid-cols-3">
        {recipes.map((recipe) => (
          <li key={recipe.anchor} className="min-w-0">
            <a
              href={recipeHref(recipe)}
              onClick={rememberHomeStack}
              className="block h-full rounded-lg border border-fd-border p-3 hover:bg-fd-accent"
            >
              <span className="block font-medium text-fd-primary">{recipe.title[locale]}</span>
              <span className="text-sm text-fd-muted-foreground">{recipe.stack}</span>
            </a>
          </li>
        ))}
      </ul>
      <div>
        <h3 id="forms-showcase-title" className="font-semibold">{ru ? 'Внешняя витрина' : 'External showcase'}</h3>
        <p className="mt-1 text-sm text-fd-muted-foreground">
          {ru ? 'EN · React / Chakra UI · новая вкладка' : 'EN · React / Chakra UI · opens in a new tab'}
        </p>
        <ul
          aria-labelledby="forms-showcase-title"
          className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-fd-primary"
        >
          {showcase.map(({ route, title }) => (
            <li key={route}>
              <a
                href={`https://forms-example.letar.best/examples/${route}`}
                hrefLang="en"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                {title[locale]}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function BackToScenarios({ locale, adapter }: { locale: Locale; adapter?: AdapterKey }) {
  const query = adapter ? `?variant=${adapter}` : ''
  return (
    <a href={`/${locale}${query}#${scenarioAnchor}`}>
      {locale === 'ru' ? 'К практическим сценариям' : 'Back to practical scenarios'}
    </a>
  )
}

function ScenarioBackLinkWithState({ locale }: { locale: Locale }) {
  const params = useSearchParams()
  const { adapter } = useSkin()
  const from = params.get(originStackParam)
  return <BackToScenarios locale={locale} adapter={isAdapterKey(from) ? from : adapter} />
}

export function ScenarioBackLink({ locale }: { locale: Locale }) {
  return (
    <Suspense fallback={<BackToScenarios locale={locale} />}>
      <ScenarioBackLinkWithState locale={locale} />
    </Suspense>
  )
}
