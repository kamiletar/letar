import type { Framework } from './skin'

export const DEFAULT_ADAPTER = 'react-chakra'

type LocalizedText = Record<'ru' | 'en', string>

type AdapterInstall = {
  framework: Framework
  packageName: `@letar/${string}`
  installArgs: readonly string[]
  requirements: LocalizedText
  notes: LocalizedText
  npmUrl: string
}

const vueDemiNote: LocalizedText = {
  ru:
    'Только для проекта на Vue 3 с vue-demi@0.14.10: при предупреждении npm о скриптах можно задать allowScripts.vue-demi: false в package.json. Правило действует на все версии vue-demi, пересмотрите его после обновления.',
  en:
    'For Vue 3-only projects with vue-demi@0.14.10, you can set allowScripts.vue-demi to false in package.json if npm warns about install scripts. The rule applies to all versions of vue-demi, so review it after upgrading.',
}

function adapterInstall(
  framework: Framework,
  installArgs: readonly [`@letar/${string}`, ...string[]],
  requirements: LocalizedText,
  notes: LocalizedText,
): AdapterInstall {
  const packageName = installArgs[0] === '@letar/forms@3' ? '@letar/forms' : installArgs[0]
  return {
    framework,
    packageName,
    installArgs,
    requirements,
    notes,
    npmUrl: `https://www.npmjs.com/package/${packageName}`,
  }
}

export const ADAPTER_INSTALL = {
  'react-chakra': adapterInstall(
    'react',
    [
      '@letar/forms@3',
      '@tanstack/react-form@1',
      '@chakra-ui/react@3',
      '@emotion/react',
      'zod@4',
      'framer-motion',
      'react-icons',
    ],
    { ru: 'React 19 и TypeScript', en: 'React 19 and TypeScript' },
    { ru: 'Подключите ChakraProvider в приложении.', en: 'Set up ChakraProvider in your app.' },
  ),
  'react-shadcn': adapterInstall(
    'react',
    ['@letar/forms-shadcn', '@letar/forms-core', '@letar/forms-react'],
    {
      ru: 'React 19, Tailwind CSS 4, forms-core ≥0.32.0 и forms-react ≥0.26.0 в ветке 0.x',
      en: 'React 19, Tailwind CSS 4, forms-core ≥0.32.0 and forms-react ≥0.26.0 within 0.x',
    },
    {
      ru: 'Добавьте пакет в Tailwind через @source и подключите CSS-переменные темы shadcn/ui.',
      en: 'Add the package to Tailwind with @source and configure the shadcn/ui theme CSS variables.',
    },
  ),
  'react-headless': adapterInstall(
    'react',
    ['@letar/forms-react', '@letar/forms-core', '@tanstack/react-form', 'react', 'zod'],
    { ru: 'React 19, Zod 4 и forms-core ≥0.28.0 <1', en: 'React 19, Zod 4 and forms-core ≥0.28.0 <1' },
    { ru: 'Для отрисовки полей подключите свой UIKit.', en: 'Connect your own UIKit to render fields.' },
  ),
  'vue-headless': adapterInstall(
    'vue',
    ['@letar/forms-vue', '"@letar/forms-core@>=0.32.0 <1"', 'vue', '@tanstack/vue-form', 'zod'],
    {
      ru: 'Vue ≥3.4 в ветке 3.x, Zod 4 и forms-core ≥0.32.0 <1',
      en: 'Vue ≥3.4 within 3.x, Zod 4 and forms-core ≥0.32.0 <1',
    },
    vueDemiNote,
  ),
  'vue-shadcn': adapterInstall(
    'vue',
    [
      '@letar/forms-vue-shadcn',
      '@letar/forms-vue',
      '"@letar/forms-core@>=0.32.0 <1"',
      'vue',
      '@tanstack/vue-form',
      'zod',
      'reka-ui',
      'class-variance-authority',
      'clsx',
      'tailwind-merge',
      '"@lucide/vue@^1.91.0"',
    ],
    {
      ru: 'Vue ≥3.4 в ветке 3.x, Zod 4, Tailwind CSS 4, тема shadcn-vue и forms-core ≥0.32.0 <1',
      en: 'Vue ≥3.4 within 3.x, Zod 4, Tailwind CSS 4, the shadcn-vue theme and forms-core ≥0.32.0 <1',
    },
    {
      ru: `Добавьте пакет в Tailwind через @source. ${vueDemiNote.ru}`,
      en: `Add the package to Tailwind with @source. ${vueDemiNote.en}`,
    },
  ),
  angular: adapterInstall(
    'angular',
    [
      '@letar/forms-angular',
      '@letar/forms-core',
      '@angular/cdk@^22',
      '@tanstack/table-core@^9.1.2',
      'zod@^4',
      '@tiptap/core@^3',
      '@tiptap/starter-kit@^3',
      '@tiptap/extension-placeholder@^3',
    ],
    { ru: 'Angular 22 и Zod 4', en: 'Angular 22 and Zod 4' },
    {
      ru:
        'Используйте совместимые версии @angular/core, @angular/common, @angular/forms и @angular/cdk. Tiptap загружается при использовании FieldRichTextComponent.',
      en:
        'Use compatible versions of @angular/core, @angular/common, @angular/forms and @angular/cdk. Tiptap loads when you use FieldRichTextComponent.',
    },
  ),
} satisfies Record<string, AdapterInstall>

export type AdapterKey = keyof typeof ADAPTER_INSTALL

export function getAdapterInstall(key: unknown): AdapterInstall {
  return typeof key === 'string' && Object.hasOwn(ADAPTER_INSTALL, key)
    ? ADAPTER_INSTALL[key as AdapterKey]
    : ADAPTER_INSTALL[DEFAULT_ADAPTER]
}
