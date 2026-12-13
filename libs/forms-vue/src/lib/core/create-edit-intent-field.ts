import { type EditIntentValue, emptyEditIntentValue, startEditIntentValue } from '@letar/forms-core/edit-intent'
import { getAtPath } from '@letar/forms-core/security'
import { defineComponent, h, nextTick, type PropType, ref, type VNode, watch } from 'vue'
import { type FieldRenderArgs } from './create-field'
import { resolveFieldMeta, withFieldValidation } from './field-wiring'
import { useAppFormContext } from './form-context'

interface EditIntentAppearance {
  view: string
  edit: string
  mask: string
  action: string
}

type WrapEditIntent = (
  args: Pick<FieldRenderArgs, 'name' | 'label' | 'required' | 'hasError' | 'errorMessage'>,
  content: VNode,
) => VNode | string | null

export function createEditIntentField(wrap: WrapEditIntent, appearance: EditIntentAppearance) {
  return defineComponent({
    name: 'FieldEditIntent',
    props: {
      name: { type: String, required: true },
      label: { type: String, default: undefined },
      displayValue: { type: String, required: true },
      emptyValue: { type: null as unknown as PropType<unknown>, required: true },
      editLabel: { type: String, default: 'Заменить' },
      cancelLabel: { type: String, default: 'Оставить текущее' },
      disabled: { type: Boolean, default: false },
    },
    setup(props, { slots }) {
      const { form, schema } = useAppFormContext()
      const { fieldSchema, label, required, fullPath } = resolveFieldMeta(schema, props.name, props.label, undefined)
      const editor = ref<HTMLElement | null>(null)
      const editButton = ref<HTMLButtonElement | null>(null)
      const intent = form.useStore((state: { values: unknown }) => getAtPath(state.values, fullPath))
      // Дочернее поле обновляет `${fullPath}.value`; TanStack сам не перепроверяет схему родительского поля.
      watch(intent, () => form.validateField(fullPath, 'change'))

      async function startEdit() {
        form.setFieldValue(fullPath, startEditIntentValue(props.emptyValue))
        await nextTick()
        editor.value?.querySelector<HTMLElement>(
          'input:not([type="hidden"]):enabled, textarea:enabled, select:enabled, [contenteditable="true"]',
        )?.focus()
      }

      async function cancelEdit() {
        form.setFieldValue(fullPath, emptyEditIntentValue())
        await nextTick()
        editButton.value?.focus()
      }

      return () =>
        withFieldValidation(form, fullPath, fieldSchema, (field, hasError, errorMessage) => {
          const value = field.state.value as EditIntentValue<unknown> | undefined
          const content = value?.isEdited
            ? h('div', { ref: editor, class: appearance.edit, 'data-field-name': fullPath }, [
              slots.default?.(),
              h('button', { type: 'button', class: appearance.action, onClick: cancelEdit }, props.cancelLabel),
            ])
            : h('div', { class: appearance.view, 'data-field-name': fullPath }, [
              h('span', { class: appearance.mask }, props.displayValue),
              h(
                'button',
                {
                  ref: editButton,
                  type: 'button',
                  class: appearance.action,
                  disabled: props.disabled,
                  onClick: startEdit,
                },
                props.editLabel,
              ),
            ])

          return wrap({ name: props.name, label, required, hasError, errorMessage }, content)
        })
    },
  })
}
