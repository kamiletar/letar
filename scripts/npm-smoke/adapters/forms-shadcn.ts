import { createForm, FieldCity, Form } from '@letar/forms-shadcn'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'

const AppForm = createForm({ extraFields: { Name: Form.Field.String } })
if (AppForm.Field.City !== FieldCity || !Form.Button.Submit) { throw new Error('Неполный API Form') }
const html = renderToString(
  createElement(
    AppForm,
    { initialValue: { title: 'Проба' } },
    createElement(AppForm.Field.Name, { name: 'title', label: 'Заголовок' }),
    createElement(AppForm.Button.Submit, null, 'Сохранить'),
  ),
)
if (!html.includes('Проба') || !html.includes('Сохранить')) { throw new Error('Форма не отрисована') }
