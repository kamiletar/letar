import { CodeFile } from './code-file/code-file'
import { ScenarioBackLink } from './scenario-navigation'

export function VueCompositionExample({ locale }: { locale: 'ru' | 'en' }) {
  const ru = locale === 'ru'

  return (
    <>
      <details id="vue-composition">
        <summary>{ru ? 'Vue-форма с дочерним полем' : 'Vue form with a child field'}</summary>
        <p>
          {ru
            ? 'Сохраните оба файла в одной папке. Родитель хранит значение и проверяет его через TanStack Form и Zod. Дочернее поле получает значение и ошибку через props и отправляет изменения типизированным событием.'
            : 'Save both files in the same folder. The parent owns the value and validates it with TanStack Form and Zod. The child receives the value and error as props and emits typed changes.'}
        </p>
        <p>
          {ru ? 'Импортируйте ParentForm и выведите' : 'Import ParentForm and render'}{' '}
          <code>{'<ParentForm name-id="workshop-name" />'}</code>.
        </p>
        <CodeFile path="apps/form-docs/examples/vue-composition/ParentForm.vue" title="ParentForm.vue" lang="vue" />
        <CodeFile path="apps/form-docs/examples/vue-composition/NameField.vue" title="NameField.vue" lang="vue" />
        <p>
          {ru
            ? 'Отправьте пустую форму. Поле покажет ошибку и свяжет её с именем. Введите Anna, чтобы ошибка исчезла, и отправьте форму снова. Под кнопкой появится имя участника.'
            : 'Submit the empty form to see the error associated with the name input. Enter Anna to clear it and submit again. The participant’s name appears below the button.'}
        </p>
      </details>
      <p>
        <ScenarioBackLink locale={locale} />
      </p>
    </>
  )
}
