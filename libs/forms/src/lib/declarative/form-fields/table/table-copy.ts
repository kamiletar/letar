import { resolveTranslation } from '@letar/forms-core/i18n'
import { useFormI18n } from '@letar/forms-react'

const russianPluralRules = new Intl.PluralRules('ru')
const russianRowForms: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'строка', few: 'строки' }

const tableCopy = {
  en: {
    addRow: 'Add row',
    addMobile: 'Add',
    deleteRow: 'Delete row',
    deleteMobile: 'Delete',
    deleteSelected: 'Delete selected',
    empty: 'No data. Click “Add row”',
    emptyMobile: 'No data',
    rowCount: (count: number) => `${count} ${count === 1 ? 'row' : 'rows'}`,
  },
  ru: {
    addRow: 'Добавить строку',
    addMobile: 'Добавить',
    deleteRow: 'Удалить строку',
    deleteMobile: 'Удалить',
    deleteSelected: 'Удалить выбранные',
    empty: 'Нет данных. Нажмите "Добавить строку"',
    emptyMobile: 'Нет данных',
    rowCount: (count: number) => `${count} ${russianRowForms[russianPluralRules.select(count)] ?? 'строк'}`,
  },
}

type TableTextKey = Exclude<keyof typeof tableCopy.en, 'rowCount'>

export function useTableEditorText() {
  const i18n = useFormI18n()
  const copy = i18n?.locale.toLowerCase().startsWith('en') ? tableCopy.en : tableCopy.ru
  const text = (key: TableTextKey) => resolveTranslation(i18n?.t, `forms.tableEditor.${key}`) ?? copy[key]
  const rowCount = (count: number) =>
    resolveTranslation(i18n?.t, 'forms.tableEditor.rowCount', { count }) ?? copy.rowCount(count)

  return { text, rowCount }
}
