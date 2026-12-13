import { describe, expectTypeOf, it } from 'vitest'
import { createForm, Form, type MaskedInputFieldProps } from '../../index'

describe('Публичные типы MaskedInput', () => {
  const AppForm = createForm({})

  it('принимает подсказку и все виды масок через оба API', () => {
    expectTypeOf(Form.Field.MaskedInput).parameter(0).toEqualTypeOf<MaskedInputFieldProps>()
    expectTypeOf(AppForm.Field.MaskedInput).parameter(0).toEqualTypeOf<MaskedInputFieldProps>()

    for (const Field of [Form.Field.MaskedInput, AppForm.Field.MaskedInput]) {
      void <Field name="code" mask="999-999" formatDescription="Две группы по три цифры" />
      void <Field name="code" mask={['999', '9999']} formatDescription="Три или четыре цифры" />
      void <Field
        name="code"
        mask={(raw) => raw.startsWith('1') ? '199' : null}
        formatDescription="После единицы две цифры"
      />
      // @ts-expect-error Число не является шаблоном маски
      void <Field name="code" mask={123} />
    }
  })
})
