import { parseFields, type PlaygroundField } from '@/lib/playground'
import { Button, Input, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useDemoLocale } from '../_components/demo-locale'

export function FieldBuilder({ fields, update, disabled }: {
  fields: PlaygroundField[]
  update: (input: string) => void
  disabled: boolean
}) {
  const lang = useDemoLocale()
  const ru = lang === 'ru'
  const [index, setIndex] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [type, setType] = useState('text')
  const edit = index === null ? undefined : fields[index]
  function open(i: number) {
    setIndex(i)
    setType(fields[i]?.type ?? 'text')
    setError('')
  }
  return (
    <fieldset disabled={disabled}>
      <Stack gap="3">
        {fields.map((field, i) => (
          <div key={field.name} className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" maxW="full" onClick={() => open(i)}>
              <span className="truncate">{ru ? 'Изменить ' : 'Edit '}{field.label}</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={fields.length === 1}
              aria-label={(ru ? 'Удалить ' : 'Delete ') + field.label}
              onClick={() => update(JSON.stringify(fields.filter((_, position) => position !== i), null, 2))}
            >
              {ru ? 'Удалить' : 'Delete'}
            </Button>
          </div>
        ))}
        <Button disabled={fields.length >= 10} onClick={() => open(fields.length)}>
          {ru ? 'Добавить поле' : 'Add field'}
        </Button>
        {index !== null && (
          <form
            key={index}
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              const next: unknown[] = [...fields]
              next[index] = {
                type,
                name: data.get('name'),
                label: data.get('label'),
                ...(type === 'text' ? { min: Number(data.get('min')) } : {}),
              }
              try {
                const valid = parseFields(JSON.stringify(next), lang)
                update(JSON.stringify(valid, null, 2))
                setIndex(null)
              } catch (reason) {
                setError(reason instanceof Error ? reason.message : String(reason))
              }
            }}
          >
            <Stack gap="3">
              <label>
                {ru ? 'Ключ' : 'Key'}
                <Input name="name" required defaultValue={edit?.name} autoComplete="off" />
              </label>
              <label>
                {ru ? 'Подпись' : 'Label'}
                <Input name="label" required defaultValue={edit?.label} />
              </label>
              <label>
                {ru ? 'Тип' : 'Type'}
                <select
                  className="block rounded border p-2"
                  value={type}
                  onChange={(event) => setType(event.target.value)}
                >
                  <option>text</option>
                  <option>email</option>
                </select>
              </label>
              {type === 'text' && (
                <label>
                  {ru ? 'Минимум символов' : 'Minimum length'}
                  <Input
                    name="min"
                    type="number"
                    min={0}
                    max={500}
                    required
                    defaultValue={edit?.type === 'text' ? edit.min : 2}
                  />
                </label>
              )}
              {error && <Text role="alert" color="fg.error">{error}</Text>}
              <Button type="submit">{ru ? 'Сохранить поле' : 'Save field'}</Button>
              <Button type="button" variant="ghost" onClick={() => setIndex(null)}>{ru ? 'Отмена' : 'Cancel'}</Button>
            </Stack>
          </form>
        )}
      </Stack>
    </fieldset>
  )
}
