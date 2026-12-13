# Testing

Тестирование мобильного UI.

## Доступна ли отправка

Сверено 13.12.2026. Сначала воспроизведи в браузере, затем отдельно на iOS Safari и
Android Chrome с экранной клавиатурой. Для каждого прогона запиши устройство или эмулятор,
ОС, браузер и версии, размеры окна, ориентацию, состояние баннеров, ожидаемое и фактическое
действия. Если телефона нет, отметь «не проверено». Снимок и изменение высоты окна дают
сведения о вёрстке, поведение системной клавиатуры на них не проверишь.

1. Начни с 320×640 CSS px. Для обычной вертикальной формы проверь отсутствие потери
   функций и необходимости прокручивать в двух направлениях
   ([WCAG 2.2 AA, 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)).
   Повтори на ширине телефона. Оставь баннер cookie в чистом профиле, раскрой его,
   проверь также с предложением офлайн-режима, если есть. Сравни с экраном без баннеров.
2. Пройди форму через Tab и Shift+Tab. Проверь видимый индикатор фокуса и отдельно,
   не скрывают ли слои страницы целиком компонент, получивший фокус
   ([2.4.11 AA](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)).
   Частичное перекрытие само по себе этого не доказывает.
3. Коснись последнего поля, введи тестовое значение, вызови и исправь ошибку. Не закрывая
   клавиатуру, прокрути до конца. Видны ли поле, ошибка и действие над нижней панелью?
   Сравни `document.documentElement.clientHeight` с `window.visualViewport?.height`
   и запиши `offsetTop` у visualViewport при прокрутке и изменении размера.
   [Экранная клавиатура](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport)
   может уменьшить только видимую область, оставив размеры макета прежними.
   [Динамическая высота](https://www.w3.org/TR/css-values-4/#viewport-relative-lengths)
   может остаться прежней. [env(safe-area-inset-bottom)](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/env)
   задаёт безопасный нижний отступ. По нему нельзя надёжно определить высоту клавиатуры.
4. На тестовых данных в независимых попытках коснись центра и точки в 2 CSS px от нижнего
   края кнопки без `force`. Сопоставь `getBoundingClientRect()` слоёв и
   `document.elementFromPoint(x, y)` (потомок кнопки допустим) с фактическим получателем
   события и результатом. Проверь, что ушла ровно одна отправка и значение сохранилось.
   Отметь, если первое касание лишь закрыло клавиатуру или вызвало чужое действие.
5. Закрой клавиатуру вручную, проверь сохранность ввода, прокрутку, фокус и обе точки снова.
   Поверни телефон с открытым вводом и верни обратно. Повтори проверки с клавиатурой и без,
   учитывая вырез, боковые отступы, индикатор жестов и изменение высоты панели браузера.

### Где искать перекрытие в Letar

[CookieBanner](/libs/ui/src/lib/cookie-banner.tsx) публикует высоту видимого баннера.
[StickyActionBar](/libs/ui/src/lib/sticky-action-bar.tsx) складывает
`--letar-cookie-banner-height` и `--letar-offline-consent-banner-height` для `bottom`,
а безопасный отступ добавляет внутри панели. Сверь значения с высотами после переноса текста
и скрытия баннера. На короткой странице проверь порядок слоёв до прилипания панели.
На длинной проверь запас прокрутки под последнее поле с учётом `--letar-sticky-actionbar-height`
и баннеров. Исправь смещение или запас у фактического контейнера прокрутки и перепроверь
оба действия, включая управление самим баннером.

## Chrome DevTools

### Device Mode

1. Открой DevTools: `F12` или `Ctrl+Shift+I`
2. Toggle Device Mode: `Ctrl+Shift+M`
3. Выбери устройство или задай размер вручную

### Предустановленные устройства

| Устройство         | Ширина | Breakpoint  |
| ------------------ | ------ | ----------- |
| iPhone SE          | 375px  | `base`      |
| iPhone 12/13/14    | 390px  | `base`      |
| iPhone 14 Pro Max  | 430px  | `base`/`sm` |
| Samsung Galaxy S20 | 360px  | `base`      |
| iPad Mini          | 768px  | `md`        |
| iPad               | 810px  | `md`        |
| iPad Pro 11"       | 834px  | `md`        |
| iPad Pro 12.9"     | 1024px | `lg`        |

### Responsive Mode

- Потяни за край viewport для произвольного размера
- Используй preset breakpoints в toolbar

### Touch simulation

- Автоматически включается в Device Mode
- Круглый курсор вместо стрелки
- Click → tap events

### Throttling

| Preset  | Download | Latency |
| ------- | -------- | ------- |
| Slow 3G | 400 Kbps | 400ms   |
| Fast 3G | 1.4 Mbps | 150ms   |
| Offline | 0        | —       |

---

## Тестирование на реальных устройствах

### Локальная сеть

```bash
# Запуск dev сервера с доступом из сети
nx dev <app> -- --hostname 0.0.0.0

# Или напрямую
npx next dev --hostname 0.0.0.0
```

Открой на телефоне: `http://<IP компьютера>:3000`

### Найти IP

```bash
# Windows
ipconfig

# macOS/Linux
ifconfig | grep inet
```

### USB debugging (Android)

1. Включи Developer Mode на телефоне
2. Подключи по USB
3. `chrome://inspect` в Chrome
4. Remote debugging

### Safari Web Inspector (iOS)

1. Настройки → Safari → Advanced → Web Inspector
2. Подключи iPhone к Mac
3. Safari → Develop → [Device Name]

---

## Чеклист мобильного UI

### Touch & Interaction

- [ ] [Размер целей и исключения](touch-friendly.md) проверены отдельно от касаний
- [ ] Касание края не активирует соседнюю кнопку
- [ ] Нет hover-only элементов
- [ ] Важные действия в thumb zone (низ экрана)

### Typography

- [ ] Текст читаем без зума (16px+ для body)
- [ ] Line-height достаточный (1.5+)
- [ ] Контраст текста 4.5:1 минимум

### Forms

- [ ] Input font-size 16px+ (предотвращает zoom на iOS)
- [ ] Правильные `inputMode` для клавиатуры
- [ ] `autoComplete` атрибуты
- [ ] Labels видимы и связаны с inputs
- [ ] Отправка доступна с клавиатурой и после её закрытия

### Layout

- [ ] Нет горизонтального скролла
- [ ] Layout не ломается при повороте
- [ ] Проверена видимая высота при открытом вводе
- [ ] Safe area учтена (iPhone notch)

### Navigation

- [ ] Меню доступно (Drawer / Bottom Nav)
- [ ] Back navigation работает
- [ ] Active states видимы

### Images

- [ ] `sizes` prop для responsive loading
- [ ] Lazy loading для below-the-fold
- [ ] `priority` для above-the-fold

### Performance

- [ ] Тест на Slow 3G
- [ ] Lighthouse Mobile score 90+
- [ ] First Contentful Paint < 2s

---

## Viewport Units

```tsx
// dvh — dynamic viewport height
// Может реагировать на панели браузера без изменения при показе клавиатуры
<Box h="100dvh" />

// svh — small viewport height (минимальная)
// Когда browser chrome показан
<Box minH="100svh" />

// lvh — large viewport height (максимальная)
// Когда browser chrome скрыт
<Box maxH="100lvh" />

// vh — классический (может обрезаться)
<Box h="100vh" />  // ⚠️ Проблемы на mobile
```

### Когда использовать

| Unit  | Использование                        |
| ----- | ------------------------------------ |
| `dvh` | Полноэкранные layout (чаты, модалки) |
| `svh` | Минимальная высота страницы          |
| `lvh` | Редко нужен                          |
| `vh`  | Избегай на mobile                    |

---

## Safe Area (iPhone notch)

```tsx
// Padding для notch и home indicator
<Box pb="env(safe-area-inset-bottom)">
  <BottomNavigation />
</Box>

// Все стороны
<Box
  pt="env(safe-area-inset-top)"
  pb="env(safe-area-inset-bottom)"
  pl="env(safe-area-inset-left)"
  pr="env(safe-area-inset-right)"
>
  {children}
</Box>
```

### В CSS

```css
/* В global.css */
.safe-area-bottom {
  padding-bottom: env(safe-area-inset-bottom);
}
```

### viewport-fit в meta tag

```html
<!-- В layout.tsx через metadata -->
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

---

## Lighthouse Mobile

### Запуск

1. DevTools → Lighthouse tab
2. Device: Mobile
3. Categories: Performance, Accessibility, Best Practices
4. Generate report

### Целевые показатели

| Метрика        | Target  |
| -------------- | ------- |
| Performance    | 90+     |
| Accessibility  | 100     |
| Best Practices | 100     |
| FCP            | < 2s    |
| LCP            | < 2.5s  |
| CLS            | < 0.1   |
| TBT            | < 300ms |

---

## Playwright тесты

### Эмуляция устройств

```typescript
import { devices, test } from '@playwright/test'

// Использование preset
test.use({ ...devices['iPhone 14'] })

// Или кастомные настройки
test.use({
  viewport: { width: 375, height: 667 },
  isMobile: true,
  hasTouch: true,
})
```

### Тест responsive layout

```typescript
test('sidebar скрыт на mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/dashboard')

  const sidebar = page.locator('[data-testid="sidebar"]')
  await expect(sidebar).not.toBeVisible()

  const mobileMenu = page.locator('[data-testid="mobile-menu-button"]')
  await expect(mobileMenu).toBeVisible()
})

test('sidebar виден на desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/dashboard')

  const sidebar = page.locator('[data-testid="sidebar"]')
  await expect(sidebar).toBeVisible()
})
```

### Touch events

```typescript
test('tap открывает меню', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/')

  await page.tap('[data-testid="mobile-menu-button"]')

  const drawer = page.locator('[data-testid="mobile-drawer"]')
  await expect(drawer).toBeVisible()
})
```

---

## См. также

- [breakpoints.md](breakpoints.md) — Значения брейкпоинтов
- [touch-friendly.md](touch-friendly.md) — Touch targets
