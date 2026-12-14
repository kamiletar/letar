import { FieldString } from '@letar/forms-vue-shadcn'
import { AppForm } from '@letar/forms-vue/core'
import { defineComponent, h, ref } from 'vue'
import { z } from 'zod'

const schema = z.object({ name: z.string().trim().min(2, 'Enter at least two characters') })

export const VueShadcnWorkshopForm = defineComponent({
  setup() {
    const initialValue = { name: '' }
    const submittedName = ref('')
    function onSubmit(value: Record<string, unknown>) {
      const parsed = schema.safeParse(value)
      submittedName.value = parsed.success ? parsed.data.name : ''
    }

    return () => [
      h(AppForm, { schema, initialValue, onSubmit }, {
        default: () => [
          h(FieldString, { name: 'name', label: 'Name' }),
          h('button', { type: 'submit' }, 'Register'),
        ],
      }),
      h('p', { role: 'status' }, submittedName.value),
    ]
  },
})
