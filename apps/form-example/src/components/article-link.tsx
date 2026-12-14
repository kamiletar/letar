'use client'

import { HStack, Link, Text } from '@chakra-ui/react'
import { usePathname } from 'next/navigation'
import { LuBookOpen } from 'react-icons/lu'

const guides: Record<string, string> = {
  '/examples/advanced-fields': 'fields/specialized',
  '/examples/all-fields': 'fields',
  '/examples/analytics': 'guides/analytics',
  '/examples/async-validation': 'guides/async-validation',
  '/examples/auto-fields': 'guides/auto-fields',
  '/examples/auto-fields-advanced': 'guides/auto-fields',
  '/examples/autosave': 'guides/autosave',
  '/examples/basic': 'quick-start',
  '/examples/calculated': 'guides/calculated-fields',
  '/examples/captcha': 'guides/captcha',
  '/examples/comparison': 'guides/comparison',
  '/examples/conditional': 'guides/conditional-fields',
  '/examples/constraints': 'guides/validation',
  '/examples/conversational': 'guides/conversational-mode',
  '/examples/credit-card': 'guides/credit-card',
  '/examples/data-grid': 'guides/data-grid',
  '/examples/debug-values': 'guides/debug-values',
  '/examples/depends-on': 'guides/depends-on',
  '/examples/documents': 'guides/russian-documents',
  '/examples/groups': 'guides/groups-arrays',
  '/examples/i18n': 'guides/i18n',
  '/examples/matrix-choice': 'guides/matrix-choice',
  '/examples/mcp-demo': 'guides/mcp',
  '/examples/multi-step': 'guides/multi-step',
  '/examples/offline': 'guides/offline',
  '/examples/persistence': 'guides/persistence',
  '/examples/plain-text': 'guides/plain-text',
  '/examples/readonly': 'guides/readonly-view',
  '/examples/recipes': 'guides/form-templates',
  '/examples/security': 'guides/security',
  '/examples/server-errors': 'guides/server-errors',
  '/examples/signature': 'guides/signature',
  '/examples/skeleton': 'guides/form-skeleton',
  '/examples/survey-fields': 'guides/survey-fields',
  '/examples/table-editor': 'guides/table-editor',
  '/examples/templates': 'guides/form-templates',
  '/examples/testing-utilities': 'guides/testing-utilities',
  '/examples/theming': 'guides/custom-uikit',
  '/examples/undo-redo': 'guides/undo-redo',
  '/examples/url-prefill': 'guides/url-prefill',
  '/examples/validation': 'guides/validation',
  '/examples/watch': 'guides/field-watchers',
  '/examples/zenstack': 'guides/zenstack-plugin',
}

export function ArticleLink({ guidePath, label = 'Guide' }: { guidePath?: string; label?: string }) {
  const pathname = usePathname()
  const guide = guidePath ?? guides[pathname]

  if (!guide) {
    return null
  }

  return (
    <Link
      href={`https://forms.letar.best/en/docs/${guide}`}
      target="_blank"
      rel="noopener noreferrer"
      color="fg.muted"
      _hover={{ color: 'fg' }}
      fontSize="sm"
    >
      <HStack gap={1.5}>
        <LuBookOpen />
        <Text>{label}</Text>
      </HStack>
    </Link>
  )
}
