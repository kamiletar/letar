# Навигация и фокус

Для одной строки ссылок достаточно `nav`. Если ссылки не помещаются, используй [Drawer Chakra](https://chakra-ui.com/docs/components/drawer).
В шапке сопоставь `hideFrom="md"` у триггера и `hideBelow="md"` у широкой навигации.
Ниже пример для обычных путей. В локализованном приложении используй его компонент Link.

```tsx
'use client'

import { Button, CloseButton, Drawer, Portal } from '@chakra-ui/react'
import Link from 'next/link'

export function MobileMenu() {
  return (
    <Drawer.Root placement="start">
      <Drawer.Trigger asChild>
        <Button hideFrom="md" minH="44px">Меню</Button>
      </Drawer.Trigger>
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>Разделы сайта</Drawer.Title>
            </Drawer.Header>
            <Drawer.CloseTrigger asChild>
              <CloseButton aria-label="Закрыть меню" minW="44px" minH="44px" />
            </Drawer.CloseTrigger>
            <Drawer.Body overflowY="auto">
              <nav aria-label="Основная">
                <Drawer.ActionTrigger asChild>
                  <Button asChild variant="ghost" minH="44px">
                    <Link href="/catalog">Каталог</Link>
                  </Button>
                </Drawer.ActionTrigger>
              </nav>
            </Drawer.Body>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}
```

Если панель [раздувает шапку](/.claude/docs/chakra-drawer-missing-positioner-inline-render.md),
проверь `Drawer.Positioner` вокруг `Content`. Сравни высоту шапки и положение логотипа
до открытия и после. Заголовок `Drawer.Title` даёт диалогу имя.

## Приёмка модальной панели

По [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) проверь следующее.

1. На узкой ширине проверь имя из `Drawer.Title` в дереве доступности и цикл Tab/Shift+Tab
   внутри панели. Открой через Enter и касанием. Фокус внутри, начало длинного текста видно.
   При необходимости задай `initialFocusEl` на заголовок с `tabIndex={-1}`.
2. Фон недоступен. Последняя ссылка достижима прокруткой. Есть видимая кнопка закрытия.
3. Escape и кнопка закрывают панель и возвращают фокус на триггер. При переходе по ссылке
   проверь адрес, закрытие и логичное начало работы на новой странице.
4. Расширь окно с открытой панелью. До порога повтори проверку имени и цикла фокуса.
   При пересечении порога Portal может остаться видимым после скрытия триггера.
   Если меню должно закрыться, управляй `open` и `onOpenChange`, верни фокус на видимую
   ссылку широкой навигации через `finalFocusEl`. Проверь снятие блокировки прокрутки
   и следующий Tab. При возврате к узкой ширине меню остаётся закрытым и открывается снова.

## Другие сценарии

- Нижняя навигация по маршрутам — `nav` со ссылками и `aria-current="page"` у текущей.
  Дай различимые подписи и активное состояние помимо цвета. Для фиксированной панели
  добавь `pb="calc(0.5rem + env(safe-area-inset-bottom, 0px))"`. Зарезервируй в прокрутке
  фактическую высоту панели вместе с этим отступом один раз. [Проверь баннеры](testing.md).
- Для переключения панелей внутри страницы используй `Tabs.Root`, `Tabs.List`,
  `Tabs.Trigger` и `Tabs.Content` с согласованными `value`. Если список прокручивается
  горизонтально, проверь стрелки и автоматическое появление активной вкладки в поле зрения.
- При сокращении хлебных крошек оставь понятный путь к родителю. Кнопку истории проверь
  при прямом открытии URL без предыдущей страницы приложения.
