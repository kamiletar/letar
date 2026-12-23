---
paths:
  - "**/middleware.ts"
  - "**/proxy.ts"
---

# Next.js 16 и proxy.ts

Для нового кода используй `proxy.ts`. При миграции сохрани маршрутизацию, локали,
исключения для статики и API, правила редиректов и `config.matcher`.
Используй именованный `proxy(request: NextRequest)` и `NextResponse` из `next/server`.
Сверь [пример приложения](/apps/archetest/src/proxy.ts) и
[исключения для метаданных](/.claude/docs/nextjs-intl-matcher-metadata-routes.md).

Проверка маршрута не заменяет авторизацию в обработчиках. Для Better Auth сверь
[правила доступа](auth.md). Протестируй гостя, авторизованного пользователя и отсутствие роли.
