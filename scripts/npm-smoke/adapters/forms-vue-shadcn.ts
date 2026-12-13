import { AppForm } from '@letar/forms-vue'
import { FieldCity, FieldCombobox, FieldEditIntent, FieldNumber, FieldRating } from '@letar/forms-vue-shadcn'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { z } from 'zod/v4'

if (!FieldCity || !FieldCombobox || !FieldEditIntent) { throw new Error('Нет публичных полей Vue') }
const html = await renderToString(createSSRApp({
  render: () =>
    h(AppForm, {
      schema: z.object({ qty: z.number(), rating: z.number() }),
      initialValue: { qty: 3, rating: 2 },
      onSubmit: () => {},
    }, {
      default: () => [h(FieldNumber, { name: 'qty', min: 1, step: 2 }), h(FieldRating, { name: 'rating', count: 3 })],
    }),
}))
// Название оценки задаёт кнопка. Декоративная звезда не должна дублировать его.
if (html.match(/<svg\b[^>]*aria-hidden="true"/g)?.length !== 3 || !html.includes('aria-label="2 из 3"')) {
  throw new Error('Проверьте иконки и доступные названия кнопок рейтинга Vue')
}
if (!html.includes('<input')) { throw new Error('Поле Vue не отрисовано') }
