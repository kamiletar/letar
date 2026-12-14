import { type AdapterKey, DEFAULT_ADAPTER } from '@/lib/adapter-install'
import type { ReactNode } from 'react'
import { CodeFile } from './code-file/code-file'
import { QuickStartVariant } from './quick-start-variant'
import { VueCompositionExample } from './vue-composition-example'

type Locale = 'ru' | 'en'
type AlternativeAdapter = Exclude<AdapterKey, typeof DEFAULT_ADAPTER>

const examples: Record<
  AlternativeAdapter,
  { filename: string; language: 'tsx' | 'ts'; integration: Record<Locale, string> }
> = {
  'react-shadcn': {
    filename: 'ShadcnWorkshopForm.tsx',
    language: 'tsx',
    integration: {
      ru:
        'Подключите тему shadcn/ui и источник классов в Tailwind CSS 4. Импортируйте и отрисуйте <ShadcnWorkshopForm />.',
      en: 'Configure the shadcn/ui theme and class source in Tailwind CSS 4. Import and render <ShadcnWorkshopForm />.',
    },
  },
  'react-headless': {
    filename: 'HeadlessWorkshopForm.tsx',
    language: 'tsx',
    integration: {
      ru:
        'Импортируйте и отрисуйте <HeadlessWorkshopForm />. FormGroup и useFormGroup задают путь participant.name. В этом примере разметку и валидацию предоставляет HTML. Для полей библиотеки нужен собственный UIKit.',
      en:
        'Import and render <HeadlessWorkshopForm />. FormGroup and useFormGroup resolve the participant.name path. This example uses HTML controls and validation. Library fields require your own UIKit.',
    },
  },
  'vue-headless': {
    filename: 'VueWorkshopForm.ts',
    language: 'ts',
    integration: {
      ru:
        'Импортируйте VueWorkshopForm в корневой компонент Vue и выведите <VueWorkshopForm />. AppForm связывает Zod-схему и нативное поле FieldInput.',
      en:
        'Import VueWorkshopForm into your root Vue component and render <VueWorkshopForm />. AppForm connects the Zod schema to the native FieldInput control.',
    },
  },
  'vue-shadcn': {
    filename: 'VueShadcnWorkshopForm.ts',
    language: 'ts',
    integration: {
      ru:
        'Подключите тему shadcn-vue и источник классов в Tailwind CSS 4. Импортируйте VueShadcnWorkshopForm и выведите <VueShadcnWorkshopForm />.',
      en:
        'Configure the shadcn-vue theme and class source in Tailwind CSS 4. Import VueShadcnWorkshopForm and render <VueShadcnWorkshopForm />.',
    },
  },
  angular: {
    filename: 'WorkshopForm.component.ts',
    language: 'ts',
    integration: {
      ru:
        'Добавьте WorkshopFormComponent в imports родительского standalone-компонента Angular 22 и вставьте <app-workshop-form /> в его шаблон. Схема проверяет значения в обработчике formSubmit.',
      en:
        'Add WorkshopFormComponent to the parent Angular 22 standalone component’s imports and place <app-workshop-form /> in its template. The formSubmit handler validates values against the schema.',
    },
  },
}

export function QuickStartExamples({ locale, children }: { locale: Locale; children: ReactNode }) {
  const ru = locale === 'ru'

  function renderExample(adapter: AlternativeAdapter) {
    const example = examples[adapter]
    return (
      <>
        <p>
          <a href={`/${locale}/docs/installation?variant=${adapter}`}>
            {ru ? 'Установите пакеты для выбранного стека' : 'Install the packages for your stack'}
          </a>.
        </p>
        <p>
          {ru ? 'Сохраните пример в файле' : 'Save the example in'} <code>{example.filename}</code>.{' '}
          {example.integration[locale]}
        </p>
        <CodeFile
          path={`apps/form-docs/examples/quick-start/${example.filename}`}
          title={example.filename}
          lang={example.language}
        />
        <p>
          {ru
            ? 'Введите Anna и нажмите Register. Под кнопкой появится имя участника.'
            : 'Enter Anna and select Register. The participant’s name appears below the button.'}
        </p>
        {adapter === 'vue-headless' || adapter === 'vue-shadcn' ? <VueCompositionExample locale={locale} /> : null}
      </>
    )
  }

  return (
    <QuickStartVariant
      chakra={
        <>
          {children}
          <p>
            <a href={`/${locale}#workshop`}>
              {ru ? 'Попробовать форму записи на Chakra UI' : 'Try the Chakra UI workshop form'}
            </a>
          </p>
        </>
      }
      alternatives={{
        'react-shadcn': renderExample('react-shadcn'),
        'react-headless': renderExample('react-headless'),
        'vue-headless': renderExample('vue-headless'),
        'vue-shadcn': renderExample('vue-shadcn'),
        angular: renderExample('angular'),
      }}
    />
  )
}
