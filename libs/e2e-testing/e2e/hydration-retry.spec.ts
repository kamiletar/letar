import { expect, test } from '@playwright/test'
import { checkWithHydrationRetry, setInputFilesWithHydrationRetry } from '../src/lib/hydration-retry'

test('чекбокс повторяет потерянный клик и сохраняет уже выбранное состояние', async ({ page }) => {
  await page.setContent('<label><input type="checkbox" data-attempts="0" /> Согласие</label>')
  const checkbox = page.getByRole('checkbox', { name: 'Согласие' })
  await checkbox.evaluate((input) => {
    input.addEventListener('click', (event) => {
      input.dataset.attempts = String(Number(input.dataset.attempts) + 1)
      if (input.dataset.attempts === '1') { event.preventDefault() }
    })
  })

  await checkWithHydrationRetry(checkbox, checkbox, 1_800)
  await checkWithHydrationRetry(checkbox, checkbox, 1_800)
  await expect(checkbox).toBeChecked()
  await expect(checkbox).toHaveAttribute('data-attempts', '2')
})

test('загрузка файла повторяет потерянное событие change', async ({ page }) => {
  await page.setContent('<input type="file" data-attempts="0" /><button disabled>Продолжить</button>')
  const fileInput = page.locator('input[type="file"]')
  const proceed = page.getByRole('button', { name: 'Продолжить' })
  await fileInput.evaluate((input) => {
    input.addEventListener('change', () => {
      input.dataset.attempts = String(Number(input.dataset.attempts) + 1)
      if (input.dataset.attempts === '2') { document.querySelector('button')!.disabled = false }
    })
  })

  await setInputFilesWithHydrationRetry(
    fileInput,
    { name: 'test.txt', mimeType: 'text/plain', buffer: Buffer.from('тест') },
    { locator: proceed, state: 'enabled' },
    1_800,
  )
  await expect(proceed).toBeEnabled()
  await expect(fileInput).toHaveAttribute('data-attempts', '2')
})
