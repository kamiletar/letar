import { openDevSessionPage } from '@letar/e2e-testing'
import { type Browser, expect, type Page, test } from '@playwright/test'

/**
 * E2E: кабинет психолога целиком (Фаза 4, пул 2026-09-24, волна 6).
 *
 * Сценарий на двух пользователях в двух контекстах браузера:
 * 1. психолог входит и нажимает «Я специалист» — кабинет пуст;
 * 2. клиент в настройках привязывает психолога по email;
 * 3. психолог видит клиента в списке, открывает карточку и добавляет заметку;
 * 4. психолог пишет клиенту сообщение — клиент видит его в настройках (волна 7.5).
 *
 * Сессии — через `/api/auth/dev-session` (как в `safety-net.spec.ts`): нужен
 * `DEV_SESSION_TOKEN` в окружении раннера и `ALLOW_DEV_SESSION=true` у приложения.
 *
 * Email уникальный на каждый прогон: staging-БД персистентна, а связь клиент↔психолог
 * и роль PSYCHOLOGIST — состояние, которое с фиксированной identity копилось бы между
 * прогонами (см. `.claude/docs/persistent-e2e-user-resource-exhaustion.md`).
 */

const RUN = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const PSY_EMAIL = `e2e-cabinet-psy-${RUN}@archetest.test`
const CLIENT_EMAIL = `e2e-cabinet-client-${RUN}@archetest.test`

/** Открытые страницы — их контексты закрывает `afterEach`: `openDevSessionPage` оставляет это вызывающему. */
const openedPages: Page[] = []

/**
 * Страница под dev-session в отдельном контексте браузера (cookie психолога и клиента не смешиваются).
 * Общий `openDevSessionPage` заодно проверяет ответ и финальный адрес — 403 даёт понятную ошибку,
 * а не тест, который молча идёт дальше без сессии.
 */
async function signIn(browser: Browser, email: string): Promise<Page> {
  const token = process.env['DEV_SESSION_TOKEN']
  if (!token) {
    throw new Error('DEV_SESSION_TOKEN не задан в окружении e2e-раннера — dev-session вернёт 403')
  }
  const baseURL = test.info().project.use.baseURL
  if (!baseURL) {
    throw new Error('baseURL не задан в playwright.config.ts — некуда отправлять запрос dev-session')
  }
  // Раньше redirect не передавали — роут вёл на '/ru', а next-intl сворачивает дефолтную локаль в '/'.
  // Хелпер сверяет итоговый адрес с redirect, поэтому указываем уже свёрнутый '/': страница та же.
  const page = await openDevSessionPage({ browser, baseURL, token, email, redirect: '/' })
  openedPages.push(page)
  return page
}

test.describe('кабинет психолога', () => {
  test.afterEach(async () => {
    await Promise.all(openedPages.splice(0).map((page) => page.context().close()))
  })

  test('привязка клиента, карточка клиента, заметка', async ({ browser }) => {
    test.setTimeout(180_000)

    // 1. Психолог назначает себя специалистом
    const psy = await signIn(browser, PSY_EMAIL)
    await psy.goto('/ru/cabinet')
    await psy.getByRole('button', { name: 'Я специалист' }).click()
    await expect(psy.getByText('Пока нет привязанных клиентов')).toBeVisible({ timeout: 30_000 })

    // 2. Клиент привязывает психолога по email
    const client = await signIn(browser, CLIENT_EMAIL)
    await client.goto('/ru/settings')
    await client.getByRole('textbox', { name: 'Email психолога' }).fill(PSY_EMAIL)
    await client.getByRole('button', { name: 'Привязать' }).click()
    const preview = client.getByRole('dialog', { name: 'Доступ психолога' })
    await expect(preview.getByText(PSY_EMAIL, { exact: true })).toBeVisible()
    await expect(preview.getByText(/Не увидит: ваши ответы/)).toBeVisible()
    await preview.getByRole('button', { name: 'Подтвердить доступ' }).click()
    await expect(preview).toBeHidden()
    await expect(client.getByText(PSY_EMAIL).first()).toBeVisible({ timeout: 30_000 })

    // 3. Психолог видит клиента и добавляет заметку
    await psy.reload()
    // Ссылка на карточку — на имени клиента; строку находим по email (он в соседней ячейке)
    const clientRow = psy.getByRole('row').filter({ hasText: CLIENT_EMAIL })
    await expect(clientRow).toBeVisible({ timeout: 30_000 })
    await expect(clientRow.getByText('Активен')).toBeVisible()
    await clientRow.getByRole('link').click()
    await expect(psy).toHaveURL(/\/cabinet\/[^/]+$/, { timeout: 30_000 })

    const note = `Первая встреча ${RUN}`
    await psy.getByPlaceholder('Текст заметки...').fill(note)
    await psy.getByRole('button', { name: 'Добавить заметку' }).click()
    await expect(psy.getByText(note)).toBeVisible({ timeout: 30_000 })

    // Заметка переживает перезагрузку — она в БД, а не только в состоянии компонента
    await psy.reload()
    await expect(psy.getByText(note)).toBeVisible({ timeout: 30_000 })

    // 4. Сообщение клиенту (волна 7.5): психолог пишет из карточки, клиент видит его в настройках
    //    с отметкой «новое», а психолог после этого — отметку «Прочитано»
    const message = `Жду вас в четверг ${RUN}`
    await psy.getByLabel('Сообщение').fill(message)
    await psy.getByRole('button', { name: 'Отправить' }).click()
    await expect(psy.getByText(message)).toBeVisible({ timeout: 30_000 })
    await expect(psy.getByText('Не прочитано')).toBeVisible()

    await client.reload()
    const inbox = client.getByTestId('psychologist-messages')
    await expect(inbox.getByText(message)).toBeVisible({ timeout: 30_000 })
    await expect(inbox.getByText('новое', { exact: true })).toBeVisible()

    await expect(async () => {
      await psy.reload()
      await expect(psy.getByText('Прочитано', { exact: true })).toBeVisible({ timeout: 5_000 })
    }).toPass({ timeout: 30_000 })

    // 5. Клиент отзывает доступ — кабинет психолога показывает связь как отозванную, без ссылки.
    //    Регрессия: политика User скрывает от психолога неактивных клиентов, и include клиента
    //    приходил null — список падал целиком
    await client.getByRole('button', { name: 'Отозвать доступ' }).click()
    await client.getByRole('dialog').getByRole('button', { name: 'Отозвать', exact: true }).click()
    await expect(client.getByRole('button', { name: 'Отозвать доступ' })).toHaveCount(0, { timeout: 30_000 })

    await psy.goto('/ru/cabinet')
    const revokedRow = psy.getByRole('row').filter({ hasText: CLIENT_EMAIL })
    await expect(revokedRow.getByText('Отозван')).toBeVisible({ timeout: 30_000 })
    await expect(revokedRow.getByRole('link')).toHaveCount(0)

    // Написанное до отзыва остаётся у клиента, уже без отметки «новое»
    await client.reload()
    await expect(client.getByTestId('psychologist-messages').getByText(message)).toBeVisible({ timeout: 30_000 })
    await expect(client.getByTestId('psychologist-messages').getByText('новое', { exact: true })).toHaveCount(0)

    // 6. Фильтр списка: поиск сужает таблицу, состояние живёт в URL и переживает перезагрузку
    await psy.getByLabel('Поиск').fill('нет-такого-клиента')
    await expect(psy.getByText('Под фильтр никто не попал.')).toBeVisible({ timeout: 30_000 })
    await expect(psy).toHaveURL(/search=/, { timeout: 30_000 })
    await psy.reload()
    await expect(psy.getByText('Под фильтр никто не попал.')).toBeVisible({ timeout: 30_000 })
    await psy.getByLabel('Поиск').fill(RUN)
    await expect(psy.getByRole('row').filter({ hasText: CLIENT_EMAIL })).toBeVisible({ timeout: 30_000 })
  })
})
