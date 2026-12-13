import { AppForm } from '@letar/forms-vue'
import { FieldCity, FieldCombobox, FieldEditIntent, FieldNumber } from '@letar/forms-vue-shadcn'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { z } from 'zod/v4'

if (!FieldCity || !FieldCombobox || !FieldEditIntent) { throw new Error('Нет публичных полей Vue') }
const html = await renderToString(createSSRApp({
  render: () =>
    h(AppForm, { schema: z.object({ qty: z.number() }), initialValue: { qty: 3 }, onSubmit: () => {} }, {
      default: () => h(FieldNumber, { name: 'qty', min: 1, step: 2 }),
    }),
}))
if (!html.includes('<input')) { throw new Error('Поле Vue не отрисовано') }
