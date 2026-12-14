import { expect, type Locator, type Page, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const locales = [
  {
    lang: 'ru',
    width: 320,
    scheme: 'dark',
    framework: 'Фреймворк примеров кода',
    skin: 'Оформление примеров кода',
    stack: 'Стек форм',
    basic: 'базовое-использование',
    full: 'полный-пример',
    fullLink: 'полном примере',
    rowSelection: 'выбор-строк',
    soon: 'скоро',
    unavailable: 'Для этого стека пока нет примера.',
  },
  {
    lang: 'en',
    width: 1366,
    scheme: 'light',
    framework: 'Code example framework',
    skin: 'Code example skin',
    stack: 'Forms stack',
    basic: 'basic-usage',
    full: 'full-example',
    fullLink: 'full example',
    rowSelection: 'row-selection',
    soon: 'soon',
    unavailable: 'An example for this stack is coming later.',
  },
] as const

function normalizeSource(source: string) {
  return source.replace(/\r\n/g, '\n').trim()
}

async function expectVisibleSource(group: Locator, path: string, markers: readonly (string | RegExp)[] = []) {
  const expected = normalizeSource(readFileSync(resolve(__dirname, '../../..', path), 'utf8'))
  const visible = group.locator('pre:visible')
  await expect(visible).toHaveCount(1)
  await expect.poll(async () => normalizeSource(await visible.textContent() ?? '')).toBe(expected)
  for (const marker of markers) {
    await expect(visible).toContainText(marker)
  }
}

type Locale = (typeof locales)[number]

async function followFullExample(page: Page, sourceAnchor: string, locale: Locale) {
  const heading = page.getByRole('main').locator(`h2[id="${sourceAnchor}"]`)
  const sectionText = heading.locator(`xpath=following-sibling::p[preceding-sibling::h2[1][@id="${sourceAnchor}"]]`)
  const link = sectionText.getByRole('link', { name: locale.fullLink, exact: true })
  const target = `#${locale.full}`
  await expect(heading).toBeVisible()
  await expect.poll(async () => decodeURIComponent(await link.getAttribute('href') ?? '')).toBe(target)
  await link.press('Enter')
  await expect(page).toHaveURL((url) => decodeURIComponent(url.hash) === target)
}

async function expectReactSources(
  group: Locator,
  stack: Locator,
  skin: Locator,
  demo: string,
  markers: readonly (string | RegExp)[] = [],
) {
  const chakra = skin.getByRole('link', { name: 'Chakra UI', exact: true })
  const shadcn = skin.getByRole('link', { name: 'shadcn/ui', exact: true })
  await expect(stack).toHaveValue('react-chakra')
  await expect(chakra).toHaveAttribute('aria-current', 'true')
  await expectVisibleSource(group, `apps/form-develop-app/${demo}`, markers)
  await shadcn.press('Enter')
  await expect(stack).toHaveValue('react-shadcn')
  await expect(shadcn).toHaveAttribute('aria-current', 'true')
  await expectVisibleSource(group, `apps/form-develop-app-shadcn/${demo}`, markers)
}

const linkedExamples = [
  {
    route: 'guides/multi-step',
    demo: 'src/app/steps-demo/page.tsx',
    section: { en: 'navigation-button-props', ru: 'пропсы-кнопок-навигации' },
    markers: [
      "prevProps={{ 'data-assist-id': 'steps-demo.prev' }}",
      "nextProps={{ 'data-assist-id': 'steps-demo.next' }}",
      "submitProps={{ 'data-assist-id': 'steps-demo.submit' }}",
    ],
  },
  {
    route: 'fields/select',
    demo: 'src/app/select-demo/page.tsx',
    section: { en: 'nativeselect', ru: 'nativeselect' },
    markers: [/<(?:Form\.Field\.NativeSelect|FieldNativeSelect)\b[^>]*\boptions=/],
  },
] as const

for (const locale of locales) {
  for (const guide of ['table-editor', 'data-grid'] as const) {
    test(`SkinCodeFile · ${guide} · ${locale.lang}`, async ({ page }) => {
      await page.setViewportSize({ width: locale.width, height: 900 })
      await page.emulateMedia({ colorScheme: locale.scheme })
      const route = `/${locale.lang}/docs/guides/${guide}`
      const demo = `src/app/${guide}-demo/page.tsx`
      await page.goto(`${route}?variant=react-chakra#${locale.basic}`)

      const main = page.getByRole('main')
      const stack = page.getByRole('combobox', { name: locale.stack })
      const framework = main.getByRole('navigation', { name: locale.framework })
      const group = framework.locator('..')
      const skin = group.getByRole('navigation', { name: locale.skin })

      await expect(page.locator('html')).toHaveAttribute('lang', locale.lang)
      await expect(page.locator('html')).toHaveClass(new RegExp(locale.scheme))
      await expect(main.locator(`h2[id="${locale.basic}"]`)).toBeVisible()
      await expect(main.locator(`h3[id="${locale.full}"]`)).toBeVisible()
      await expect(framework).toHaveCount(1)
      if (guide === 'table-editor') {
        await followFullExample(page, locale.rowSelection, locale)
      }
      await expectReactSources(group, stack, skin, demo, guide === 'table-editor' ? [/^\s+selectable\s*$/m] : [])

      const angular = framework.locator('[aria-disabled="true"]').filter({ hasText: 'Angular' })
      await expect(angular).toHaveText(`Angular (${locale.soon})`)
      if (guide === 'table-editor') {
        const vue = framework.getByRole('link', { name: 'Vue', exact: true })
        await vue.press('Enter')
        await expect(stack).toHaveValue('vue-shadcn')
        await expect(vue).toHaveAttribute('aria-current', 'true')
        await expect(skin).toBeHidden()
        await expectVisibleSource(group, 'libs/forms-vue-shadcn/demo/examples/table-editor-demo.ts')
      } else {
        const vue = framework.locator('[aria-disabled="true"]').filter({ hasText: 'Vue' })
        await expect(vue).toHaveText(`Vue (${locale.soon})`)
        for (const adapter of ['vue-shadcn', 'angular'] as const) {
          await page.goto(`${route}?variant=${adapter}#${locale.full}`)
          await expect(stack).toHaveValue(adapter)
          await expect(group.locator('p:visible')).toHaveText(locale.unavailable)
          await expect(group.locator('pre:visible')).toHaveCount(0)
        }
      }
    })
  }

  for (const { route, demo, section, markers } of linkedExamples) {
    test(`SkinCodeFile · ссылка на полный пример · ${route} · ${locale.lang}`, async ({ page }) => {
      await page.setViewportSize({ width: locale.width, height: 900 })
      await page.emulateMedia({ colorScheme: locale.scheme })
      await page.goto(`/${locale.lang}/docs/${route}?variant=react-chakra#${section[locale.lang]}`)
      await expect(page.locator('html')).toHaveAttribute('lang', locale.lang)
      await followFullExample(page, section[locale.lang], locale)

      const main = page.getByRole('main')
      const stack = page.getByRole('combobox', { name: locale.stack })
      const framework = main.getByRole('navigation', { name: locale.framework })
      const group = framework.locator('..')
      const skin = group.getByRole('navigation', { name: locale.skin })
      await expect(framework).toHaveCount(1)
      await expect(main.locator(`[id="${locale.full}"]`)).toBeVisible()
      await expectReactSources(group, stack, skin, demo, markers)
    })
  }
}
