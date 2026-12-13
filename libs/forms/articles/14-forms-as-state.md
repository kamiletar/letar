# Фильтры каталога как состояние формы

Два фильтра меняют список без отправки формы. У каждого состояния есть адрес, которым можно поделиться.

Поиск и наличие влияют на одну выдачу. Когда пользователь делится ссылкой, получатель должен увидеть те же параметры. Для этого запишем оба значения в URL и восстановим их при загрузке.

## Работающий пример

[Установите зависимости](00-quick-start.md), сохраните код в `Catalog.tsx` и выведите `<Catalog />` в браузере.

```tsx
'use client'

import { ChakraProvider, defaultSystem, Stack } from '@chakra-ui/react'
import { Form, useFormUrlSync, useTypedFormSubscribe } from '@letar/forms'
import { z } from 'zod/v4'

const schema = z.object({ search: z.string().optional(), available: z.boolean() })
const defaults = { search: '', available: false }
const products = [
  { title: 'Кружка', available: true },
  { title: 'Кувшин', available: false },
  { title: 'Ваза', available: true },
]

function Results() {
  const { TypedSubscribe } = useTypedFormSubscribe<z.infer<typeof schema>>()
  return (
    <TypedSubscribe
      selector={({ search, available }) =>
        products
          .filter((item) => !available || item.available)
          .filter((item) => item.title.toLowerCase().includes((search ?? '').trim().toLowerCase()))
          .map((item) => item.title)
          .join(', ')}
    >
      {(titles) => <output>{titles || 'Ничего не найдено'}</output>}
    </TypedSubscribe>
  )
}

export function Catalog() {
  const { initialValue } = useFormUrlSync({ fields: ['search', 'available'], defaults })
  return (
    <ChakraProvider value={defaultSystem}>
      <Form schema={schema} initialValue={initialValue} onSubmit={async () => {}}>
        <Stack gap="4" maxW="md" mx="auto" p="6">
          <Form.UrlSync fields={['search', 'available']} defaults={defaults} />
          <Form.Field.String name="search" label="Название" />
          <Form.Field.Checkbox name="available" label="Только в наличии" />
          <Results />
        </Stack>
      </Form>
    </ChakraProvider>
  )
}
```

Введите «к» и отметьте «Только в наличии». В списке останется «Кружка». Обновите страницу. После загрузки фильтры восстановятся из параметров `search` и `available`.

![Включён фильтр наличия, в списке осталась кружка](images/14-filter.png)

## Кто за что отвечает

- `useFormUrlSync` читает начальные значения из адреса. При серверном рендеринге сначала видны значения по умолчанию.
- `Form.UrlSync` обновляет выбранные параметры при изменении формы. Используйте один набор полей и начальных значений в обоих местах.
- `TypedSubscribe` получает результат селектора. В примере это строка с названиями товаров.
- Для отложенного обновления списка используйте `<Form.Subscribe debounce={300}>` внутри формы.

Параметры адреса видны в истории браузера. Выбирайте для синхронизации только публичные фильтры.

## Форма vs useState: когда что выбрать

| Сценарий                        | Рекомендация                                              |
| ------------------------------- | --------------------------------------------------------- |
| 1-2 независимых фильтра         | `useState` — проще                                        |
| 3+ взаимосвязанных фильтра      | `Form` — единый стейт, сброс кнопкой                      |
| Фильтры + URL-синхронизация     | `Form` + `Form.UrlSync`                                   |
| Настройки с Apply/Cancel        | `Form` — `isDirty` + `reset()` из коробки                 |
| Dashboard-контролы              | `Form` — валидация + URL + единый источник                |
| Поисковая строка (только текст) | `useState` + debounce — не нужна вся инфраструктура формы |

Ключевой вопрос: **нужна ли валидация, сброс к дефолту или URL-синхронизация?** Если хотя бы одно — форма оправдана.

---

[Другие сценарии и примеры](https://forms.letar.best/ru/docs/guides/filters-state).
