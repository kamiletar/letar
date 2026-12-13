# Первая форма на @letar/forms

В проекте React 19 с TypeScript установите зависимости.

```bash
npm install @letar/forms@3.1.2 @tanstack/react-form@1 @chakra-ui/react@3 @emotion/react zod@4 framer-motion react-icons
```

Сохраните код в `WorkshopForm.tsx` и выведите `<WorkshopForm />` на странице. В примере уже есть провайдеры Chakra и переводов. Если они подключены в корне приложения, оставьте только внутреннюю часть.

```tsx
'use client'

import { Box, ChakraProvider, defaultSystem, Heading, Stack } from '@chakra-ui/react'
import { Form, FormI18nProvider } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'

const schema = z.object({
  name: z.string().trim().min(2, 'Введите хотя бы два символа').meta({ ui: { title: 'Имя' } }),
  email: z.email('Проверьте адрес почты').meta({ ui: { title: 'Электронная почта' } }),
})

export function WorkshopForm() {
  const [result, setResult] = useState('')
  return (
    <ChakraProvider value={defaultSystem}>
      <FormI18nProvider locale="ru">
        <Box maxW="lg" mx="auto" p="6" borderWidth="1px" rounded="2xl" bg="bg">
          <Form
            schema={schema}
            initialValue={{ name: '', email: '' }}
            onSubmit={async (value) => {
              setResult(`${value.name}, вы в списке участников!`)
            }}
          >
            <Stack gap="4">
              <Heading size="xl">Запись на мастер-класс</Heading>
              <Form.Field.String name="name" />
              <Form.Field.String name="email" />
              <Form.Button.Submit>Записаться</Form.Button.Submit>
              <Box role="status" minH="6" color="green.fg">{result}</Box>
            </Stack>
          </Form>
        </Box>
      </FormI18nProvider>
    </ChakraProvider>
  )
}
```

Введите «Я» и `anna@`, нажмите «Записаться». Под обоими полями появятся ошибки. Исправьте данные на «Анна» и `anna@example.org` и повторите отправку. Под кнопкой появится «Анна, вы в списке участников!».

`onSubmit` получает проверенные данные напрямую. Этот пример показывает подтверждение локально. Он не отправляет запросов и не сохраняет запись после перезагрузки.

![После исправления полей форма подтверждает участие Анны](images/00-workshop.png)

## Что дальше

- **Документация:** [forms.letar.best](https://forms.letar.best)
- **Интерактивные примеры:** [forms-example.letar.best](https://forms-example.letar.best)
- **Исходный код примеров:** [GitHub](https://github.com/kamiletar/letar/tree/main/apps/form-example)
- **MCP для AI:** `npx -y @letar/form-mcp@3.0.0` — AI-ассистент узнает про все 50+ полей

Хотите понять, _зачем_ это нужно и какие проблемы решает? Читайте [статью 1: Формы в React — почему всё ещё больно](01-why-forms-hurt.md).

---

## Все статьи цикла

0. Первая форма на @letar/forms _(вы здесь)_
1. [Формы в React — почему всё ещё больно](01-why-forms-hurt.md)
2. [Zod `.meta()` — одна схема для валидации и UI](02-zod-meta-single-source.md)
3. [Compound Components vs конфиг-объекты](03-compound-components.md)
4. [50+ полей: от String до CreditCard](04-40-fields.md)
5. [Мультистеп формы и условный рендеринг](05-multistep-conditional.md)
6. [Массивы и вложенные объекты](06-arrays-groups.md)
7. [FromSchema: генерируем форму из одной строки](07-from-schema.md)
8. [От БД до формы](08-zenstack-pipeline.md)
9. [Offline-first формы](09-offline-first.md)
10. [i18n: формы на любом языке](10-i18n.md)
11. [MCP: как дать AI контекст для работы с формами](11-mcp-ai.md)
12. [Релиз: как мы опенсорсили form-библиотеку](12-open-source.md)
13. [Аналитика полей](13-analytics.md)
14. [Формы как состояние фильтров](14-forms-as-state.md)
