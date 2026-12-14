<script setup lang="ts">
const props = defineProps<{ id: string; modelValue: string; error?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string]; blur: [] }>()

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <label :for="props.id">Name</label>
  <input
    :id="props.id"
    :value="props.modelValue"
    :aria-invalid="props.error ? 'true' : undefined"
    :aria-describedby="props.error ? props.id + '-error' : undefined"
    @input="onInput"
    @blur="emit('blur')"
  />
  <p v-if="props.error" :id="props.id + '-error'" role="alert">{{ props.error }}</p>
</template>
