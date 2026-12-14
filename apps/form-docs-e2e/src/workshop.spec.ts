import { expect, test } from '@playwright/test'

for (const lang of ['ru', 'en']) {
  test('Мастер-класс без передачи данных ' + lang, async ({ page }) => {
    const leaks: string[] = []
    page.on('request', (request) => {
      if (/anna|example.org/i.test(request.url() + request.postData())) { leaks.push(request.url()) }
    })
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/' + lang)
    const preview = page.locator('#workshop')
    const name = preview.getByRole('textbox').first()
    const email = preview.getByRole('textbox').last()
    const submit = preview.getByRole('button', { name: lang === 'ru' ? 'Записаться' : 'Register' })
    await submit.click({ timeout: 8000 })
    await expect(name).toBeFocused()
    await name.fill('Я')
    await email.fill('anna@')
    await submit.click()
    await expect(preview.locator('[aria-invalid=true]')).toHaveCount(2)
    await name.fill('Анна')
    await email.fill('anna@example.org')
    await submit.click()
    await expect(preview.getByRole('status')).toContainText('Анна')
    await preview.getByText('JSON', { exact: true }).click()
    await expect(preview.getByText(/"email": "anna@example.org"/)).toBeVisible()
    await email.fill('new@example.org')
    await expect(preview.getByRole('status')).toBeEmpty()
    expect(leaks).toEqual([])
  })
}
