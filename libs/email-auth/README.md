# @letar/email-auth

Общий сценарий входа по ссылке или коду из одного письма. Приложение задаёт
правила выбора аккаунта, отправку письма и разрешённые маршруты возврата.

- `@letar/email-auth/server` предоставляет плагин Better Auth, адаптер PostgreSQL
  и SQL для миграции. Передайте Prisma-клиент в `createPostgresEmailSignInStore`,
  добавьте `EMAIL_SIGN_IN_POSTGRES_DDL` в миграцию приложения и регулярно вызывайте
  `store.pruneExpired()`. Подключите `emailSignIn({ store, confirmationPath, sendEmail })`.
  Плагин по умолчанию выдаёт сессию существующему пользователю с подтверждённым адресом.
  Для OIDC адаптер может привязать разрешённое продолжение к новой сессии через
  `resolveContinuation`. Итоговый адрес повторно проверяется на принадлежность origin приложения.
- `@letar/email-auth/client` предоставляет `createEmailSignInActions`,
  `EmailSignInFlow` и `EmailSignInLinkConfirmation`. Передайте рендереры форм
  приложения и используйте его тему Chakra. Формы можно собрать на `@letar/forms`
  через экземпляр `createForm` приложения или на нативных полях. При необходимости
  передайте `verification.streamUrl` со значением `/api/auth/email-sign-in/verification-stream`
  и `verification.checkSession`. Поток сообщает о завершении попытки, привязанной к HttpOnly
  cookie. Функция проверяет сессию текущего браузера и сопоставляет её адрес с запросом.
- `@letar/email-auth/next` предоставляет `AuthSessionSync`,
  `AuthSessionChangeSignal` и `notifyAuthSessionChanged`. Поставьте синхронизацию
  рядом с клиентом Better Auth в клиентских провайдерах. Передайте одинаковый
  `scope` синхронизации и уведомлениям после установки или удаления cookie.

Серверному входу нужны Better Auth 1.7.30, Zod 4 и Node.js. Интерфейс использует
React и Chakra UI 3, синхронизация `next` использует Next.js 16. Потребитель
устанавливает peer-зависимости тех точек входа, которые использует.

Собрать локальный архив из монорепозитория можно через
`nx run @letar/email-auth:build:npm` и `npm pack ./libs/email-auth/dist`.
Проверка установки архива вне монорепозитория — `node scripts/npm-smoke.mjs --only=email-auth`.
Точки входа содержат скомпилированный JS и декларации типов. Тот же код доступен
через существующие экспорты `@letar/auth` и `@letar/pin-auth` внутри Letar.
