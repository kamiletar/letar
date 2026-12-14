'use client'

import { ChakraProvider, createSystem, defaultConfig, Stack } from '@chakra-ui/react'
import { Form, FormI18nProvider, useDeclarativeForm } from '@letar/forms'
import { useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { z } from 'zod/v4'

const system = createSystem({ ...defaultConfig, globalCss: {}, preflight: { scope: '#workshop' } })

// До гидратации не даём браузеру отправить содержимое формы на сервер.
const subscribe = () => () => {}
function WorkshopValues() {
  const { form } = useDeclarativeForm()
  return (
    <form.Subscribe selector={(state: { values: unknown }) => state.values}>
      {(values: unknown) => <pre className="whitespace-pre-wrap break-all">{JSON.stringify(values, null, 2)}</pre>}
    </form.Subscribe>
  )
}

export function WorkshopPreview({ lang }: { lang: 'ru' | 'en' }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false)
  const ru = lang === 'ru'
  const [result, setResult] = useState('')
  const root = useRef<HTMLElement>(null)
  const schema = useMemo(() =>
    z.object({
      name: z.string().trim().min(2, ru ? 'Введите хотя бы два символа' : 'Enter at least two characters').meta({
        ui: { title: ru ? 'Имя' : 'Name' },
      }),
      email: z.email(ru ? 'Проверьте адрес почты' : 'Check your email address').meta({
        ui: { title: ru ? 'Электронная почта' : 'Email' },
      }),
    }), [ru])
  const clear = () => setResult('')
  return (
    <section
      id="workshop"
      ref={root}
      aria-labelledby="workshop-title"
      className="mx-auto my-6 w-full min-w-0 max-w-md rounded-3xl border border-fd-border bg-fd-card p-5 text-left text-fd-card-foreground shadow-sm"
      onSubmitCapture={() =>
        requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('input[aria-invalid=true]')?.focus())}
    >
      <p className="text-xs font-medium text-fd-muted-foreground">React · Chakra UI</p>
      <h2 id="workshop-title" className="my-2 text-xl font-semibold">
        {ru ? 'Запись на мастер-класс' : 'Workshop registration'}
      </h2>
      <p className="mb-4 text-sm text-fd-muted-foreground">
        {ru
          ? 'Попробуйте отправить пустую форму, затем исправьте ошибки. Это демо без записи и отправки данных.'
          : 'Try submitting an empty form, then fix the errors. This demo never saves or sends your data.'}
      </p>
      <ChakraProvider value={system}>
        <FormI18nProvider locale={lang}>
          <fieldset disabled={!hydrated} className="min-w-0">
            <Form
              schema={schema}
              initialValue={{ name: '', email: '' }}
              onFieldChange={{ name: clear, email: clear }}
              onSubmit={(value) =>
                setResult(ru ? value.name + ', вы в списке участников!' : value.name + ', you’re on the list!')}
            >
              <Stack gap="3">
                <Form.Field.String name="name" />
                <Form.Field.String name="email" />
                <Form.Button.Submit colorPalette="teal">{ru ? 'Записаться' : 'Register'}</Form.Button.Submit>
                <div role="status">{result}</div>
                <details>
                  <summary className="cursor-pointer">{ru ? 'Схема Zod' : 'Zod schema'}</summary>
                  <pre className="whitespace-pre-wrap break-words text-sm">{'z.object({\n  name: z.string().trim().min(2),\n  email: z.email(),\n})'}</pre>
                </details>
                <details>
                  <summary className="cursor-pointer">JSON</summary>
                  <WorkshopValues />
                </details>
              </Stack>
            </Form>
          </fieldset>
        </FormI18nProvider>
      </ChakraProvider>
    </section>
  )
}
