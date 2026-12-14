import { expect, test } from '@playwright/test'

test('показывает конфликт смен, восстанавливает фокус и сохраняет скрытое расписание', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 })
  await page.goto('/schedule-intervals-demo')

  const monday = page.getByLabel('График, Понедельник, интервал 1, начало', { exact: true })
  const sundayEnd = page.getByLabel('График, Воскресенье, интервал 1, конец', { exact: true })
  const overnight = page.getByRole('checkbox', { name: 'График, Воскресенье, интервал 1, на следующий день' })
  const save = page.getByRole('button', { name: 'Сохранить график' })
  const saved = page.getByTestId('submitted-data')
  await expect(monday).toHaveValue('01:00')
  await expect(sundayEnd).toHaveValue('23:00')
  await expect(page.getByLabel('График, Суббота, режим дня')).toHaveValue('off')

  await overnight.check()
  await sundayEnd.fill('02:00')
  await expect(monday).toHaveAccessibleDescription(/Понедельник, интервал 1 пересекается с Воскресенье, интервал 1/)
  await expect(sundayEnd).toHaveAttribute('aria-invalid', 'true')
  await save.click()
  await expect(saved).toHaveCount(0)

  await page.getByRole('button', { name: 'График, Понедельник, добавить интервал' }).click()
  const remove = page.getByRole('button', { name: 'График, Понедельник, интервал 2, удалить' })
  await remove.focus()
  await page.keyboard.press('Enter')
  await expect(remove).toHaveCount(0)
  await expect(monday).toBeFocused()

  await monday.fill('')
  await expect(monday).toHaveValue('')
  await expect(monday).toHaveAccessibleDescription(/укажите корректное время начала и конца/)
  await monday.fill('02:00')
  await expect(monday).toBeFocused()
  await expect(monday).not.toHaveAttribute('aria-invalid', 'true')
  await page.getByRole('button', { name: 'Скопировать понедельник в видимые будни' }).click()
  await expect(page.getByLabel('График, Вторник, интервал 1, начало')).toHaveValue('02:00')
  await save.click()
  await expect(saved).toBeVisible()
  const data = JSON.parse(await saved.locator('code').innerText()) as { hours: Record<string, unknown> }
  expect(data.hours).toMatchObject({
    monday: { kind: 'intervals', intervals: [{ startMinute: 120, endMinute: 180, endsNextDay: false }] },
    tuesday: { kind: 'intervals', intervals: [{ startMinute: 120, endMinute: 180, endsNextDay: false }] },
    wednesday: { kind: 'intervals', intervals: [{ startMinute: 780, endMinute: 840, endsNextDay: false }] },
    saturday: { kind: 'off' },
    sunday: { kind: 'intervals', intervals: [{ startMinute: 1320, endMinute: 120, endsNextDay: true }] },
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
