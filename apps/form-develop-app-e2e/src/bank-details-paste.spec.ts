import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 375, height: 780 } })

test('проверяет выбор БИК и сохраняет ручные правки при вставке реквизитов', async ({ page }) => {
  const bankRequests: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) { bankRequests.push(request.url()) }
  })
  await page.goto('/documents-demo')

  const name = page.getByRole('textbox', { name: 'ФИО получателя' })
  const bik = page.getByRole('textbox', { name: 'БИК банка' })
  const account = page.getByRole('textbox', { name: 'Счёт получателя' })
  const open = page.getByRole('button', { name: 'Вставить реквизиты' })
  const pasted = page.getByRole('textbox', { name: 'Текст реквизитов' })

  await name.fill('Ручной получатель')
  await open.click()
  await pasted.fill('Получатель: Временный получатель')
  await page.getByRole('button', { name: 'Отменить вставку' }).click()
  await open.click()
  await expect(pasted).toHaveValue('')
  await pasted.fill([
    'Получатель: Учебный получатель',
    'БИК: 040000000',
    'БИК: 040000001',
    'р/с: 00000000000000000000',
    'к/с: 30100000000000000006',
  ].join('\n'))
  await page.getByRole('button', { name: 'Разобрать реквизиты' }).click()
  await expect(pasted).toHaveCount(0)
  await expect(bik).toHaveValue('')
  await expect(account).toHaveValue('')
  await page.getByRole('radio', { name: '040000000' }).check()
  await page.getByRole('button', { name: 'Применить выбранное' }).press('Enter')
  await expect(name).toHaveValue('Ручной получатель')
  await expect(bik).toHaveValue('040000000')
  await expect(account).toHaveValue('00000000000000000000')
  expect(bankRequests).toEqual([])
})

test('перепроверяет счёт по уже введённому БИК и учитывает правку с возвратом прежнего значения', async ({ page }) => {
  await page.goto('/documents-demo')
  const name = page.getByRole('textbox', { name: 'ФИО получателя' })
  await name.fill('Ручной получатель')
  await page.getByRole('textbox', { name: 'БИК банка' }).fill('040000000')
  await page.getByRole('button', { name: 'Вставить реквизиты' }).click()
  await page.getByRole('textbox', { name: 'Текст реквизитов' }).fill([
    'Получатель: Учебный получатель',
    'БИК: 040000000',
    'БИК: 040000001',
    'р/с: 00000000000000000000',
  ].join('\n'))
  await page.getByRole('button', { name: 'Разобрать реквизиты' }).click()
  await name.fill('Другая ручная правка')
  await name.fill('Ручной получатель')
  await expect(page.getByRole('checkbox', { name: 'Учебный получатель' })).toBeDisabled()
  await page.getByRole('radio', { name: '040000000' }).check()
  await page.getByRole('button', { name: 'Применить выбранное' }).press('Enter')
  await expect(name).toHaveValue('Ручной получатель')
  await expect(page.getByRole('textbox', { name: 'Счёт получателя' })).toHaveValue('00000000000000000000')
})
