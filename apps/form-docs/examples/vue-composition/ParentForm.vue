<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { ref } from 'vue'
import { z } from 'zod'
import NameField from './NameField.vue'

const props = defineProps<{ nameId: string }>()
const nameSchema = z.string().trim().min(2, 'Enter at least two characters')
const submittedName = ref('')
const form = useForm({
  defaultValues: { name: '' },
  onSubmit: ({ value }) => {
    submittedName.value = nameSchema.parse(value.name)
  },
})

function validateName({ value }: { value: string }): string | undefined {
  const result = nameSchema.safeParse(value)
  return result.success ? undefined : result.error.issues[0]?.message
}

function updateName(value: string, change: (value: string) => void) {
  submittedName.value = ''
  change(value)
}
</script>

<template>
  <form @submit.prevent="form.handleSubmit()">
    <form.Field name="name" :validators="{ onChange: validateName, onSubmit: validateName }">
      <template #default="{ field }">
        <NameField
          :id="props.nameId"
          :model-value="field.state.value"
          :error="field.state.meta.errors[0]"
          @update:model-value="updateName($event, field.handleChange)"
          @blur="field.handleBlur"
        />
      </template>
    </form.Field>
    <button type="submit">Register</button>
    <p role="status">{{ submittedName }}</p>
  </form>
</template>
