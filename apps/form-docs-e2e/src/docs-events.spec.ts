import { expect, test } from '@playwright/test'

test('События фиксируют действия без содержимого формы', async ({ page, baseURL }) => {
  const origin = 'https://forms.letar.best'
  if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) { test.skip() }
  const events: unknown[] = []
  await page.exposeFunction('recordDemo', (event: unknown) => events.push(event))
  await page.addInitScript(() => {
    Object.assign(window, { umami: { track: (...args: unknown[]) => Reflect.get(window, 'recordDemo')(args) } })
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          if (sessionStorage.getItem('deny')) { throw new Error('denied') }
        },
      },
    })
  })
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin && url.origin !== new URL(baseURL!).origin) { return route.abort() }
    if (url.pathname === '/api/docs-analytics') { return route.fulfill({ status: 404 }) }
    return route.fulfill({
      response: await route.fetch({ url: new URL(url.pathname + url.search, baseURL).href, maxRedirects: 0 }),
    })
  })
  const stack = page.getByRole('combobox', { name: 'Стек форм' })
  await page.goto('/ru')
  await stack.selectOption('angular')
  await page.goto(origin + '/ru')
  await stack.selectOption('vue-headless')
  const copy = page.getByRole('button', { name: 'Копировать команду' })
  await page.evaluate(() => sessionStorage.setItem('deny', '1'))
  await copy.click()
  await page.evaluate(() => sessionStorage.removeItem('deny'))
  await copy.click()
  const submit = page.getByRole('button', { name: 'Записаться' })
  await submit.click()
  const inputs = page.locator('#workshop input')
  await expect(inputs.first()).toBeFocused()
  await inputs.first().fill('Анна')
  await inputs.last().fill('anna@example.org')
  await submit.click()
  await expect(page.locator('#workshop [role=status]')).toContainText('Анна')
  await submit.click()
  await expect(page.getByText('Команда скопирована')).toBeVisible()
  await page.locator('a[href*="quick-start"]').first().click()
  await expect.poll(() => events.length).toBe(4)
  expect(events).toEqual([
    ['docs-stack', { adapter: 'vue-headless', locale: 'ru' }],
    ['docs-copy', { adapter: 'vue-headless', locale: 'ru', manager: 'npm' }],
    ['docs-recovered', { adapter: 'react-chakra', locale: 'ru' }],
    ['docs-source', { adapter: 'vue-headless', locale: 'ru' }],
  ])
  await page.goto(origin + '/ru')
  await page.evaluate(() => {
    Object.assign(window, {
      umami: {
        track: () => {
          throw new Error('blocked')
        },
      },
    })
  })
  await stack.selectOption('angular')
  await copy.click()
  await expect(page.getByText('Команда скопирована')).toBeVisible()
  await expect(page.locator('main code').first()).toContainText('@letar/forms-angular')
  expect(events).toHaveLength(4)
})
