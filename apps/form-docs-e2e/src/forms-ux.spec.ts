import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const adapters = {
  'react-chakra': 'forms',
  'react-shadcn': 'forms-shadcn',
  'react-headless': 'forms-react',
  'vue-headless': 'forms-vue',
  'vue-shadcn': 'forms-vue-shadcn',
  angular: 'forms-angular',
}
for (const [index, [adapter, pkg]] of Object.entries(adapters).entries()) {
  test('От установки до исходника · ' + adapter, async ({ page }) => {
    const ru = index % 2 === 0
    const lang = ru ? 'ru' : 'en'
    const width = [320, 390, 1366][index % 3]
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ colorScheme: ru ? 'dark' : 'light' })
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (value: string) => {
            sessionStorage.setItem('test-copy', value)
          },
        },
      })
    )
    await page.goto('/' + lang)
    const stack = page.getByRole('combobox', { name: ru ? 'Стек форм' : 'Forms stack' })
    await stack.selectOption(adapter)
    const readme = readFileSync(resolve(__dirname, '../../../libs', pkg, 'README.md'), 'utf8')
    const args = readme.match(/^npm (?:install|i) (.+)$/m)?.[1]?.trim()
    expect(args).toBeTruthy()
    for (const manager of ['npm', 'bun', 'pnpm']) {
      await page.getByRole('combobox', { name: ru ? 'Менеджер пакетов' : 'Package manager' }).selectOption(manager)
      await page.getByRole('button', { name: ru ? 'Копировать команду' : 'Copy command' }).press('Enter')
      expect(await page.evaluate(() => sessionStorage.getItem('test-copy'))).toBe(
        manager + (manager === 'npm' ? ' install ' : ' add ') + args,
      )
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    await page.locator('[data-umami-event="docs-install"]').press('Enter')
    await expect(
      page.getByRole('link', { name: '@letar/' + pkg, exact: true }).and(
        page.locator('a[href="https://www.npmjs.com/package/@letar/' + pkg + '"]'),
      ),
    ).toBeVisible()
    await page.goBack()
    await expect(stack).toHaveValue(adapter)
    const demo = page.locator('#workshop')
    const submit = demo.getByRole('button', { name: ru ? 'Записаться' : 'Register' })
    await submit.press('Enter')
    await expect(demo.getByRole('status')).toBeEmpty()
    const fields = demo.getByRole('textbox')
    await expect(fields.first()).toBeFocused()
    await fields.first().fill('Anna')
    await fields.last().fill('anna@example.org')
    await submit.press('Enter')
    await expect(demo.getByRole('status')).toContainText('Anna')
    await page.locator('main a[href*="quick-start"]').first().press('Enter')
    await expect(page).toHaveURL(new RegExp('quick-start.*variant=' + adapter))
    await expect(page.locator('main pre').first()).toBeVisible()
    await page.goBack()
    await expect(stack).toHaveValue(adapter)
    const catalog = page.locator('#form-scenarios a[href$="/examples/all-fields"]')
    await expect(catalog).toHaveAttribute('target', '_blank')
    await expect(catalog).toHaveAttribute('rel', /noopener/)
  })
}

test('Дата и время помещаются на узком экране', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  for (const lang of ['ru', 'en']) {
    await page.goto('/demo/date?lang=' + lang)
    const time = page.locator('[data-field-name="eventDate-time"]')
    await page.locator('[data-field-name="eventDate-date"]').fill('2026-12-14')
    await time.fill('13:30')
    await expect(time).toHaveValue('13:30')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
})

for (const lang of ['ru', 'en']) {
  for (const width of [320, 1366]) {
    test(`DateTimePicker · оба порядка ввода · ${lang} · ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/demo/date?lang=' + lang)
      const date = page.locator('[data-field-name="eventDate-date"]')
      const time = page.locator('[data-field-name="eventDate-time"]')
      const ru = lang === 'ru'
      await expect(date).toHaveAccessibleName(ru ? 'Дата и время события Дата' : 'Event Date & Time Date')
      await expect(time).toHaveAccessibleName(ru ? 'Дата и время события Время' : 'Event Date & Time Time')
      for (const value of ['14:30', '00:00']) {
        await time.fill(value)
        // В разных движках сегменты нативного поля могут иметь отдельные позиции Tab.
        for (let i = 0; i < 6 && await time.evaluate((el) => el === document.activeElement); i++) {
          await page.keyboard.press('Shift+Tab')
        }
        await expect(date).toBeFocused()
        await expect(date).toHaveValue('')
        await expect(time).toHaveValue(value)
        await date.fill('2026-12-14')
        const iso = '2026-12-14T' + value + ':00'
        await expect(page.getByText(iso, { exact: false }).first()).toBeVisible()
        await date.fill('')
        await expect(time).toHaveValue('')
        await date.fill('2026-12-14')
        await time.fill(value)
        await expect(page.getByText(iso, { exact: false }).first()).toBeVisible()
        await date.fill('')
      }
    })
  }
}
