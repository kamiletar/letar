import { expect, type Locator, test } from '@playwright/test'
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
    soon: 'soon',
    unavailable: 'An example for this stack is coming later.',
  },
] as const

function normalizeSource(source: string) {
  return source.replace(/\r\n/g, '\n').trim()
}

async function expectVisibleSource(group: Locator, path: string) {
  const expected = normalizeSource(readFileSync(resolve(__dirname, '../../..', path), 'utf8'))
  const visible = group.locator('pre:visible')
  await expect(visible).toHaveCount(1)
  await expect.poll(async () => normalizeSource(await visible.textContent() ?? '')).toBe(expected)
}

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
      const shadcn = skin.getByRole('link', { name: 'shadcn/ui', exact: true })

      await expect(page.locator('html')).toHaveAttribute('lang', locale.lang)
      await expect(page.locator('html')).toHaveClass(new RegExp(locale.scheme))
      await expect(main.locator(`h2[id="${locale.basic}"]`)).toBeVisible()
      await expect(main.locator(`h3[id="${locale.full}"]`)).toBeVisible()
      await expect(framework).toHaveCount(1)
      await expect(stack).toHaveValue('react-chakra')
      await expect(skin.getByRole('link', { name: 'Chakra UI', exact: true })).toHaveAttribute('aria-current', 'true')
      await expectVisibleSource(group, `apps/form-develop-app/${demo}`)

      await shadcn.press('Enter')
      await expect(stack).toHaveValue('react-shadcn')
      await expect(shadcn).toHaveAttribute('aria-current', 'true')
      await expectVisibleSource(group, `apps/form-develop-app-shadcn/${demo}`)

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
}
