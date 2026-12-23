---
paths:
  - "apps/**/*.spec.ts"
  - "apps/**/*.spec.tsx"
  - "apps/**/*-e2e/**"
  - "libs/**/*.spec.ts"
  - "apps/**/*.test.ts"
  - "apps/**/*.test.tsx"
  - "libs/**/*.spec.tsx"
  - "libs/**/*.test.ts"
  - "libs/**/*.test.tsx"
  - "scripts/**/*.test.mjs"
---

# Правила для тестирования

## TDD методология

1. **Red** — напиши тест, который падает
2. **Green** — напиши минимальный код для прохождения
3. **Refactor** — улучши код, сохраняя тесты зелёными

## Unit/Integration тесты (Vitest)

```typescript
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

describe('MyComponent', () => {
  it('отображает заголовок', () => {
    render(<MyComponent title="Тест" />)
    expect(screen.getByText('Тест')).toBeInTheDocument()
  })
})
```

## E2E тесты (Playwright)

```typescript
import { expect, test } from '@playwright/test'

test('пользователь может войти', async ({ page }) => {
  await page.goto('/signin')
  await page.fill('[name="email"]', 'test@example.com')
  await page.fill('[name="password"]', 'password123')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL('/dashboard')
})
```

## Команды

```bash
nx test <app-name>              # Unit тесты
nx e2e <app-name>-e2e           # E2E тесты — точечно, при разработке/отладке (см. ниже)
nx e2e <app-name>-e2e -- --project=chromium  # Только Chromium
```

## Где запускать E2E

Локально проверяй отдельные сценарии через `--grep` и `--project`.
Не запускай полный тяжёлый прогон на рабочей машине владельца. Пока staging недоступен,
отметь полный прогон как заблокированный. Не используй production и прежний s1.
См. [адреса и условия запуска](/.claude/docs/e2e-testing.md#где-запускать-e2e).

## Документирование

Запиши результаты в карточке проекта. Для действующего `PLAN_TESTING.md` обнови охват и выполненные фазы.

## Документация

→ Паттерны unit-тестов — `.claude/docs/unit-testing.md`; E2E-сценарии пишет агент `e2e-test-writer`
→ См. `.claude/docs/e2e-testing.md` для особенностей WebKit и Portal компонентов
