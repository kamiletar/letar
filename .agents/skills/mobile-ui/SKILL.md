---
name: mobile-ui
description: |
  Мобильный UI на Chakra UI v3: адаптивные компоненты, breakpoints, Drawer и нижняя навигация, проверка касаний, фокуса и отправки при открытой клавиатуре. Загружай ДО вёрстки шапки с Drawer и адаптивных flex-блоков и когда на mobile элементы уезжают вбок вместо переноса вниз, Drawer раздувает шапку и не занимает высоту экрана, подпись Field.Select обрезается, TS2322 на touchAction в layerStyle.
---

# Mobile UI Skill

Руководство по мобильному UI с Chakra UI v3.

## ⚠️ Ловушки (разборы в доках)

- [chakra-flexwrap-column-direction-overflow](/.claude/docs/chakra-flexwrap-column-direction-overflow.md) — `flexWrap="wrap"` рядом с `direction` column: элементы уезжают вбок
- [chakra-drawer-missing-positioner-inline-render](/.claude/docs/chakra-drawer-missing-positioner-inline-render.md) — `Drawer.Content` без `Drawer.Positioner`: блок в потоке, шапка раздувается
- [chakra-select-flex-item-maxw-collapse](/.claude/docs/chakra-select-flex-item-maxw-collapse.md) — `maxW` вокруг `Field.Select` сжимает подпись до стрелки
- [chakra-layer-style-property-allowlist](/.claude/docs/chakra-layer-style-property-allowlist.md) — `touchAction` вне списка свойств layerStyle: TS2322

## Quick Reference

### Breakpoints

| Breakpoint | px      | Описание            |
| ---------- | ------- | ------------------- |
| `base`     | 0px     | Мобильные (default) |
| `sm`       | ~480px  | Большие мобильные   |
| `md`       | ~768px  | Планшеты            |
| `lg`       | ~1024px | Ноутбуки            |
| `xl`       | ~1280px | Десктопы            |
| `2xl`      | ~1536px | Большие экраны      |

### Синтаксис

```tsx
// Object синтаксис (рекомендуется)
<Box p={{ base: 4, md: 6, lg: 8 }} />
<Box display={{ base: 'block', md: 'flex' }} />

// Hide/Show
<Box hideFrom="md">Только mobile</Box>
<Box hideBelow="md">Только desktop</Box>

// Range targeting (v3)
<Box display={{ mdToXl: 'flex' }} />  // между md и xl
<Box display={{ lgOnly: 'none' }} />  // только lg
<Box display={{ smDown: 'block' }} /> // до sm включительно
```

### Touch Targets

```tsx
// Ориентир Letar для удобства касания — 44×44 CSS px
<Button size={{ base: 'lg', md: 'md' }}>Кнопка</Button>
<IconButton minH="44px" minW="44px" aria-label="Действие" />
```

### useBreakpointValue

```tsx
import { useBreakpointValue } from '@chakra-ui/react'

const columns = useBreakpointValue({ base: 1, md: 2, lg: 3 })
const isMobile = useBreakpointValue({ base: true, md: false })
```

---

## Ключевые принципы

1. **Mobile-first** — пиши сначала для `base`, потом добавляй стили для больших экранов
2. **Размер цели.** В WCAG 2.2 AA (2.5.8) проверь квадрат 24×24 CSS px в рабочей области
   или [применимое исключение](reference/touch-friendly.md). Для удобства стремись к 44×44.
3. **Достижимость.** На ширине 320 CSS px дойди до последнего поля. Проверь фокус, прокрутку,
   получателя касания и результат в центре и у края кнопки при видимом баннере и без него.
4. **Клавиатура.** Ни `100dvh`, ни отступ safe area не гарантируют доступ к отправке.
   [Повтори проверку](reference/testing.md) при вводе, после закрытия клавиатуры и при повороте.
   Отдельно укажи результаты эмуляции, iOS и Android и что осталось непроверенным.

---

## Содержание

- [breakpoints.md](reference/breakpoints.md) — Система брейкпоинтов Chakra UI v3
- [responsive-syntax.md](reference/responsive-syntax.md) — Синтаксис responsive props
- [layouts.md](reference/layouts.md) — Адаптивные layout паттерны
- [navigation.md](reference/navigation.md) — Мобильная навигация
- [touch-friendly.md](reference/touch-friendly.md) — Touch targets, accessibility
- [patterns.md](reference/patterns.md) — Готовые паттерны из проекта
- [testing.md](reference/testing.md) — DevTools, тестирование

---

## См. также

- [UI компоненты](/.claude/docs/ui-components.md) — Chakra UI v3 паттерны
