# auth-hub

Хаб аутентификации. Централизованное управление авторизацией через Better Auth с поддержкой OAuth (Google, Yandex, VK, Telegram). Панель администратора для управления пользователями.

`/sign-in` объединяет вход и регистрацию по почте, ВКонтакте и Яндексу. Письмо для входа
содержит ссылку и шестизначный код. Существующий пароль доступен на отдельной вкладке формы.
После подтверждения почты Ключница продолжает подписанный OIDC-запрос и уведомляет свои открытые
вкладки. Старый `/sign-up` перенаправляет сюда с сохранением контекста.

[Исследование UX и план проверки с пользователями](../../.claude/docs/auth-hub-unified-entry-ux.md).

## Документация

| Файл                                     | Описание                    |
| ---------------------------------------- | --------------------------- |
| [PLAN.md](./PLAN.md)                     | Текущие задачи и приоритеты |
| [PLAN_COMPLETED.md](./PLAN_COMPLETED.md) | Реализованные фичи          |
| [PLAN_TESTING.md](./PLAN_TESTING.md)     | План тестирования           |
| [CHANGELOG.md](./CHANGELOG.md)           | История изменений           |

## Стек

- **Фреймворк:** Next.js 16 (App Router)
- **UI:** Chakra UI v3
- **Auth:** Better Auth + OAuth
- **БД:** PostgreSQL + Prisma + ZenStack

## Команды

```bash
nx dev auth-hub
nx build auth-hub
nx lint auth-hub
nx typecheck:tsgo auth-hub
```

### Проверка почтового входа

Для `07-email-sign-in.spec.ts` запустите Ключницу с отдельной PostgreSQL, примените миграции
и направьте SMTP в локальный MailHog. Задайте `AUTH_HUB_EMAIL_SIGN_IN_E2E=1`, `BASE_URL`,
`AUTH_HUB_E2E_DATABASE_URL` и `AUTH_HUB_E2E_MAILHOG_URL`. У Ключницы `BETTER_AUTH_URL` и
`NEXT_PUBLIC_APP_URL` должны совпадать с `BASE_URL` теста. Для сценария с Архетестом задайте
`AUTH_HUB_E2E_ARCHETEST_URL` и `AUTH_HUB_E2E_ARCHETEST_SECRET`. Архетест должен использовать
свою тестовую БД, `OIDC_CLIENT_ID=ah013-archetest`, тот же тестовый секрет и discovery Ключницы.
В локальном прогоне используйте разные hostname для двух приложений, например `localhost`
и `127.0.0.1`, чтобы браузер разделял их cookie.

Для прогона пароля и ключа доступа задайте `AUTH_HUB_E2E_PASSKEY=1` и
`WEBAUTHN_RP_ID=localhost` для Ключницы. Для проверки начала OAuth задайте
`AUTH_HUB_E2E_SOCIAL=1` и локальные тестовые `AUTH_YANDEX_ID` и `AUTH_YANDEX_SECRET`.

```bash
nx e2e auth-hub-e2e --excludeTaskDependencies -- --workers=1
```

---

**Последнее обновление:** 2026-12-11
