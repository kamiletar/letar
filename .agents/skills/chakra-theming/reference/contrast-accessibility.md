# Контраст и доступность

Рекомендации по цветовому контрасту для соответствия WCAG.

## Контраст состояний

Сверено 13.12.2026 с @chakra-ui/react 3.38.0 и WCAG 2.2. Для другой версии проверь установленный рецепт и тему приложения.

### От рецепта до пикселя

1. Установи, какой system передан в ChakraProvider. Для `<Button variant="solid" colorPalette="blue">` открой [рецепт](recipes.md), проверь base, variant, compoundVariants и переопределения на экземпляре. В стандартном `theme/recipes/button.js` фон — `colorPalette.solid`, текст — `colorPalette.contrast`, при наведении фон — `colorPalette.solid/90`.
2. Раскрой [семантические токены](semantic-tokens.md) через фактическую палитру. В стандартной теме `blue.solid` ведёт к `blue.600` (#2563eb), `blue.contrast` даёт белый. В Letar смотри, например, `apps/mandala/src/app/theme.ts`. При палитре fg проверь ветки `fg.solid` → `fg.500` и `fg.contrast`. Там же у solid задано сочетание нажатия с наведением с фоном /50. Проверь его отдельно от обычного hover.
3. Для каждой доступной темы проверь default, hover, focus-visible через Tab, их пересечение, disabled и, у полей, invalid с фокусом и без него. Если режим один, проверяй его. После перехода найди в Styles выигравшее правило и цепочку CSS-переменных. В Computed сними color, background-color, border, outline, box-shadow, размер, вес текста и opacity предков. Запиши по строке на тему и состояние, укажи пару итоговых цветов, отношение, критерий и вывод.
4. В Chromium на стандартной синей кнопке hover даёт альфу 0,9. Найди непрозрачную подложку. Для обычных sRGB-слоёв снизу вверх вычисляй каждый канал как `α × верх + (1 − α) × низ`, затем наложи полупрозрачный текст на полученный фон. Групповую opacity применяй к собранной группе. Для фото, градиентов и сложного смешения проверь худший участок под надписью в каждом расположении, избегай сглаженных краёв букв. Если подложка неизвестна, запроси фактический фон или снимок со слоями и вычисленные стили. До измерения вывод открыт.

### Как оценивать AA

- [1.4.3, текст](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) требует 4,5:1 для обычного текста, включая placeholder активного поля, и 3:1 для крупного (от 18 pt или 14 pt жирного). Считай по относительной яркости `(Lсвет + 0,05) / (Lтём + 0,05)`, сравнивай без округления. Белый на #838383 даёт около 3,8:1, обычный текст активной кнопки не проходит. Чёрный с альфой 0,5 на белом даёт около 4:1 и тоже не проходит.
- [1.4.11, нетекстовый контраст](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) требует 3:1 к соседним цветам для визуальных признаков, необходимых для распознавания элемента или состояния. Проверь отдельно значимую границу поля, признак ошибки и авторский контур фокуса. Декоративная рамка может быть слабее. Между фонами default и hover такого общего порога нет. Для неизменённого браузерного оформления учитывай исключение. По [2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) убедись, что клавиатурный фокус виден.
- Для действительно недоступного действия текст контрола и его оформление исключены из этих требований 1.4.3 и 1.4.11. Проверь поведение мышью и клавиатурой, одного бледного вида или aria-disabled недостаточно. Доступную отдельно инструкцию оцени как обычный текст.

### Где исправлять

Если провален только тёмный hover конкретной кнопки, назначь подходящую семантическую пару в `_hover._dark` её варианта или экземпляра. Проверь, что правило победило и наведение по-прежнему заметно. Оставь общий solid и светлую тему без изменений. Повтори матрицу кнопки и сравни Badge solid той же палитры до и после. Меняй общий токен, когда нарушено назначение самой роли на предусмотренных поверхностях. Сначала найди потребителей, включая косвенные ссылки через colorPalette, затем перепроверь их фоны и состояния в поддерживаемых темах.

В Letar [проверка сырых значений](/.claude/docs/theme-hardcode-gate-coverage.md) не измеряет контраст. Для диагностики не запускай [глобальный typegen](/.claude/docs/chakra-strict-tokens-global-typegen.md). Механика Chakra описана в [Recipes](https://chakra-ui.com/docs/theming/recipes) и [Semantic Tokens](https://chakra-ui.com/docs/theming/semantic-tokens).

## prefers-contrast

CSS media query для пользователей, предпочитающих повышенный контраст:

```css
@media (prefers-contrast: more) {
  /* Высокий контраст */
}

@media (prefers-contrast: less) {
  /* Пониженный контраст */
}

@media (prefers-contrast: no-preference) {
  /* Без предпочтений */
}
```

### Кастомное условие в Chakra

```typescript
const config = defineConfig({
  conditions: {
    contrastMore: '@media (prefers-contrast: more)',
    contrastLess: '@media (prefers-contrast: less)',
  },
})
```

```tsx
<Box color="fg" _contrastMore={{ color: 'black', bg: 'white' }} />
```

---

## Семантические токены для контраста

### Базовый паттерн

```typescript
semanticTokens: {
  colors: {
    fg: {
      DEFAULT: {
        value: {
          base: '{colors.gray.900}',
          _dark: '{colors.gray.50}',
          _contrastMore: '{colors.black}',  // Чистый чёрный
        },
      },
      muted: {
        value: {
          base: '{colors.gray.600}',
          _dark: '{colors.gray.400}',
          _contrastMore: '{colors.gray.800}',  // Темнее для контраста
        },
      },
    },
    bg: {
      DEFAULT: {
        value: {
          base: 'white',
          _dark: '{colors.gray.950}',
          _contrastMore: 'white',
        },
      },
    },
    border: {
      DEFAULT: {
        value: {
          base: '{colors.gray.200}',
          _dark: '{colors.gray.800}',
          _contrastMore: '{colors.gray.900}',  // Тёмные границы
        },
      },
    },
  },
}
```

### High Contrast Theme

```typescript
const highContrastTokens = {
  colors: {
    // Максимальный контраст текста
    fg: {
      DEFAULT: { value: { _light: 'black', _dark: 'white' } },
      muted: { value: { _light: '{colors.gray.800}', _dark: '{colors.gray.200}' } },
    },

    // Чистые фоны
    bg: {
      DEFAULT: { value: { _light: 'white', _dark: 'black' } },
      subtle: { value: { _light: '{colors.gray.100}', _dark: '{colors.gray.900}' } },
    },

    // Контрастные границы
    border: {
      DEFAULT: { value: { _light: 'black', _dark: 'white' } },
    },

    // Яркие статусные цвета
    error: {
      DEFAULT: { value: { _light: '{colors.red.700}', _dark: '{colors.red.300}' } },
    },
    success: {
      DEFAULT: { value: { _light: '{colors.green.700}', _dark: '{colors.green.300}' } },
    },
  },
}
```

---

## Проверка контраста

### Chrome DevTools

1. Открой DevTools → Elements
2. Выбери элемент с текстом
3. В Styles найди `color`
4. Кликни на цветной квадрат
5. Сверь подсказку с фактической подложкой и применимым критерием

### Инструменты

| Инструмент                                                               | Описание             |
| ------------------------------------------------------------------------ | -------------------- |
| [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) | Проверка пары цветов |
| [Colour Contrast Analyser](https://www.tpgi.com/color-contrast-checker/) | Desktop приложение   |
| axe DevTools                                                             | Расширение браузера  |
| Lighthouse                                                               | Встроено в Chrome    |

---

## Рекомендации для компонентов

### Кнопки

Используй разобранный выше вариант solid. Номер оттенка сам по себе не гарантирует контраст.

### Ссылки

```tsx
// Не только цветом — добавь подчёркивание
<Link color="blue.600" textDecoration="underline" _dark={{ color: 'blue.300' }}>
  Ссылка
</Link>
```

### Формы

```typescript
// Чёткие границы полей
input: defineRecipe({
  base: {
    borderWidth: '1px',
    borderColor: 'border',
    _focus: {
      borderColor: 'colorPalette.500',
      boxShadow: '0 0 0 1px var(--chakra-colors-colorPalette-500)',
    },
    _invalid: {
      borderColor: 'error',
      borderWidth: '2px', // Толще для ошибок
    },
  },
})
```

### Placeholder текст

```typescript
// Placeholder должен быть достаточно контрастным
semanticTokens: {
  colors: {
    fg: {
      placeholder: {
        value: {
          _light: '{colors.gray.500}',  // Проверить на реальном фоне
          _dark: '{colors.gray.500}',
        },
      },
    },
  },
}
```

---

## Focus индикаторы

Focus должен быть **всегда** видимым:

```typescript
// Глобальные стили
globalCss: {
  '*:focus-visible': {
    outline: '2px solid',
    outlineColor: 'colorPalette.500',
    outlineOffset: '2px',
  },
}

// Или в recipe
button: defineRecipe({
  base: {
    _focusVisible: {
      outline: '2px solid',
      outlineColor: 'blue.500',
      outlineOffset: '2px',
    },
  },
})
```

---

## Чеклист доступности цветов

- [ ] Обычный текст активных элементов имеет контраст ≥ 4.5:1 (AA)
- [ ] Крупный текст имеет контраст ≥ 3:1 (AA)
- [ ] Значимые признаки активных компонентов имеют контраст ≥ 3:1
- [ ] Информация передаётся не только цветом
- [ ] Focus индикаторы видны
- [ ] Проверены все доступные темы
- [ ] Протестировано с `prefers-contrast: more`
- [ ] Placeholder достаточно контрастный
- [ ] Ошибки видны не только по цвету (иконка, текст)

---

## Примеры проблем и решений

### Проблема: Серый текст на сером фоне

```tsx
// ❌ Низкий контраст
<Box bg="gray.100">
  <Text color="gray.400">Текст</Text>
</Box>

// ✅ Достаточный контраст
<Box bg="gray.100">
  <Text color="gray.700">Текст</Text>
</Box>
```

### Проблема: Только цвет для ошибок

```tsx
// ❌ Только цвет
<Text color="red.500">Неверный email</Text>

// ✅ Цвет + иконка + контекст
<HStack color="error.fg">
  <LuAlertCircle />
  <Text>Неверный формат email</Text>
</HStack>
```

### Проблема: Невидимый focus

```tsx
// ❌ Отключённый outline
<Button _focus={{ outline: 'none' }}>Click</Button>

// ✅ Кастомный видимый focus
<Button
  _focusVisible={{
    outline: '2px solid',
    outlineColor: 'blue.500',
    outlineOffset: '2px',
  }}
>
  Click
</Button>
```

## См. также

- [semantic-tokens.md](semantic-tokens.md) — Токены с условиями
- [dark-mode.md](dark-mode.md) — Dark mode
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
