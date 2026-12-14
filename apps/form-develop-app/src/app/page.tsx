import { Button, Container, Heading, Text, VStack } from '@chakra-ui/react'
import Link from 'next/link'

export default function HomePage() {
  return (
    <Container maxW="4xl" py="8">
      <VStack gap={6} align="stretch">
        <Heading size="2xl">Form Develop App</Heading>
        <Button asChild minH="44px">
          <Link href="/plain-text">PlainText: текст и история правок</Link>
        </Button>
        <Text color="gray.500">Песочница для разработки @letar/forms. Полноценный CRUDL пример с рецептами.</Text>
        <Button asChild colorPalette="blue" size="lg" width="fit-content">
          <Link href="/recipes">Перейти к рецептам</Link>
        </Button>
        <Button asChild colorPalette="teal" size="lg" width="fit-content">
          <Link href="/fields-demo">Демо полей форм</Link>
        </Button>
        <Button asChild colorPalette="purple" size="lg" width="fit-content">
          <Link href="/numeric-demo">Числовые поля (NumberInput, Currency, Percentage)</Link>
        </Button>
        <Button asChild colorPalette="purple" size="lg" width="fit-content">
          <Link href="/number-controls-demo">Field.Number: степперы и hideControls</Link>
        </Button>
        <Button asChild colorPalette="orange" size="lg" width="fit-content">
          <Link href="/masked-demo">Маскированные поля (Phone, MaskedInput)</Link>
        </Button>
        <Button asChild colorPalette="cyan" size="lg" width="fit-content">
          <Link href="/advanced-demo">Продвинутые поля (Address, Duration, DateTimePicker)</Link>
        </Button>
        <Button asChild colorPalette="cyan" size="lg" width="fit-content">
          <Link href="/provider-autofill-demo">Автозаполнение с подтверждением</Link>
        </Button>
        <Button asChild colorPalette="blue" size="lg" width="fit-content">
          <Link href="/schedule-intervals-demo">Интервалы расписания</Link>
        </Button>
        <Button asChild colorPalette="teal" size="lg" width="fit-content">
          <Link href="/error-navigation-demo">Переход к полю из сводки ошибок</Link>
        </Button>
        <Button asChild colorPalette="red" size="lg" width="fit-content">
          <Link href="/auth-demo">Аутентификация (PasswordStrength, OTPInput)</Link>
        </Button>
        <Button asChild colorPalette="yellow" size="lg" width="fit-content">
          <Link href="/offline-demo">Оффлайн формы (OfflineIndicator, SyncStatus)</Link>
        </Button>
        <Button asChild colorPalette="green" size="lg" width="fit-content">
          <Link href="/i18n-demo">Мультиязычность (FormI18nProvider, i18nKey)</Link>
        </Button>
        <Button asChild colorPalette="pink" size="lg" width="fit-content">
          <Link href="/field-change-demo">Реактивные поля (onFieldChange, Form.Watch)</Link>
        </Button>
        <Button asChild colorPalette="gray" size="lg" width="fit-content">
          <Link href="/autofill-demo">Smart Autofill (автоматический autocomplete)</Link>
        </Button>
        <Button asChild colorPalette="blue" variant="outline" size="lg" width="fit-content">
          <Link href="/utility-demo">Утилитарные (InfoBlock, Divider, Hidden)</Link>
        </Button>
        <Button asChild colorPalette="teal" variant="outline" size="lg" width="fit-content">
          <Link href="/calculated-demo">Вычисляемые поля (Form.Field.Calculated)</Link>
        </Button>
        <Button asChild colorPalette="red" variant="outline" size="lg" width="fit-content">
          <Link href="/security-demo">Security (Honeypot, Rate Limit, Secure Upload)</Link>
        </Button>
        <Button asChild colorPalette="purple" variant="outline" size="lg" width="fit-content">
          <Link href="/signature-demo">Signature (Canvas подпись + Typed mode)</Link>
        </Button>
        <Button asChild colorPalette="orange" variant="outline" size="lg" width="fit-content">
          <Link href="/documents-demo">Russian Documents (ИНН, ОГРН, БИК, СНИЛС)</Link>
        </Button>
        <Button asChild colorPalette="cyan" variant="outline" size="lg" width="fit-content">
          <Link href="/table-editor-demo">TableEditor (Инлайн-таблица для массивов)</Link>
        </Button>
        <Button asChild colorPalette="pink" variant="outline" size="lg" width="fit-content">
          <Link href="/matrix-choice-demo">MatrixChoice (Матрица для опросников)</Link>
        </Button>
        <Button asChild colorPalette="teal" variant="outline" size="lg" width="fit-content">
          <Link href="/create-option-demo">Создание записи из поля (onCreate у Select/Combobox)</Link>
        </Button>
        <Button asChild colorPalette="cyan" variant="outline" size="lg" width="fit-content">
          <Link href="/render-option-demo">Свой рендер опций (renderOption/renderValue у Select/Combobox)</Link>
        </Button>
        <Button asChild colorPalette="pink" variant="outline" size="lg" width="fit-content">
          <Link href="/edit-option-demo">Правка записи из поля (onUpdate/EditButton у Select/Combobox)</Link>
        </Button>
        <Button asChild colorPalette="teal" variant="outline" size="lg" width="fit-content">
          <Link href="/select-search-demo">Поиск в Select (searchable: порог 10, раскладка, onCreate с текстом)</Link>
        </Button>
        <Button asChild colorPalette="purple" variant="outline" size="lg" width="fit-content">
          <Link href="/zenstack-option-demo">
            ZenStack + справочник (onUpdate/onCreate/useSelected/loading на настоящих хуках)
          </Link>
        </Button>
        <Button asChild colorPalette="purple" variant="outline" size="lg" width="fit-content">
          <Link href="/registry-key-demo">Ключ реестра createForm в схеме (Select.Category в Form.AutoFields)</Link>
        </Button>
        <Button asChild colorPalette="purple" variant="outline" size="lg" width="fit-content">
          <Link href="/auto-name-demo">Автоподбор компонента реестра по имени модели (без form.fieldType)</Link>
        </Button>
        <Button asChild colorPalette="purple" variant="outline" size="lg" width="fit-content">
          <Link href="/dependent-select-demo">
            Зависимые селекты (dependsOn: страна → регион → город, компания → сотрудник)
          </Link>
        </Button>
        <Button asChild colorPalette="purple" variant="outline" size="lg" width="fit-content">
          <Link href="/confirm-dialog-select">Select внутри ConfirmDialog (список в Portal, FM-014)</Link>
        </Button>
        <Button asChild colorPalette="orange" variant="outline" size="lg" width="fit-content">
          <Link href="/dirty-guard-demo">DirtyGuard (защита от потери данных в createForm и на форме)</Link>
        </Button>
        <Button asChild colorPalette="yellow" variant="outline" size="lg" width="fit-content">
          <Link href="/survey-fields-demo">Survey Fields (ImageChoice + Likert + YesNo)</Link>
        </Button>
        <Button asChild colorPalette="red" variant="outline" size="lg" width="fit-content">
          <Link href="/async-validation-demo">Async Validation (серверная проверка)</Link>
        </Button>
        <Button asChild colorPalette="teal" variant="outline" size="lg" width="fit-content">
          <Link href="/templates-demo">Form Templates (10 готовых шаблонов)</Link>
        </Button>
        <Button asChild colorPalette="gray" variant="outline" size="lg" width="fit-content">
          <Link href="/autosave-demo">Autosave (серверное автосохранение)</Link>
        </Button>
        <Button asChild colorPalette="blue" variant="outline" size="lg" width="fit-content">
          <Link href="/conversational-demo">Conversational Mode (Typeform-стиль)</Link>
        </Button>
        <Button asChild colorPalette="purple" variant="outline" size="lg" width="fit-content">
          <Link href="/data-grid-demo">DataGrid (TanStack Table, 100+ строк)</Link>
        </Button>
        <Button asChild colorPalette="green" variant="outline" size="lg" width="fit-content">
          <Link href="/credit-card-demo">CreditCard (Ввод данных карты)</Link>
        </Button>
        <Button asChild colorPalette="green" variant="outline" size="lg" width="fit-content">
          <Link href="/slug-demo">Slug (URL-слаг, зеркалит соседнее поле)</Link>
        </Button>
        <Button asChild colorPalette="red" variant="outline" size="lg" width="fit-content">
          <Link href="/edit-intent-demo">EditIntent (замена секрета без передачи старого клиенту)</Link>
        </Button>
        <Button asChild colorPalette="cyan" variant="outline" size="lg" width="fit-content">
          <Link href="/city-demo">City (выбор города из справочника России)</Link>
        </Button>
        <Button asChild colorPalette="orange" variant="outline" size="lg" width="fit-content">
          <Link href="/captcha-demo">CAPTCHA (Turnstile, reCAPTCHA, hCaptcha)</Link>
        </Button>
        <Button asChild colorPalette="teal" size="lg" width="fit-content">
          <Link href="/filters-state-demo">
            Filters State (Form.Subscribe, Form.UrlSync, useFormRef, useActiveFiltersCount)
          </Link>
        </Button>
        <Button asChild colorPalette="cyan" variant="outline" size="lg" width="fit-content">
          <Link href="/native-attributes-demo">
            Native Attributes (Фаза 1 zenstack-form-plugin: @startsWith/@url/@phone/@date/@trim/@lower)
          </Link>
        </Button>
        <Button asChild colorPalette="cyan" variant="outline" size="lg" width="fit-content">
          <Link href="/cross-field-validation-demo">
            Cross-Field Validation (Фаза 2 zenstack-form-plugin: @@validate)
          </Link>
        </Button>
        <Button asChild colorPalette="cyan" variant="outline" size="lg" width="fit-content">
          <Link href="/meta-syntax-demo">
            Meta Syntax (Фаза 3 zenstack-form-plugin: @meta вместо @form.*)
          </Link>
        </Button>
      </VStack>
    </Container>
  )
}
