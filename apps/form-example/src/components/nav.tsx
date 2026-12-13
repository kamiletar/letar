'use client'

import { Box, Heading, HStack, Link, Separator, Stack, Text } from '@chakra-ui/react'
import NextLink from 'next/link'
import { usePathname } from 'next/navigation'
import { LuGithub } from 'react-icons/lu'

const appPages = [
  { href: '/products', label: 'Products', description: 'CRUD with database' },
  { href: '/contacts', label: 'Contacts', description: 'Form → Server Action' },
]

const exampleCategories = [
  {
    title: 'BASICS',
    items: [
      { href: '/examples/basic', label: 'Basic Form' },
      { href: '/examples/all-fields', label: 'All Fields' },
      { href: '/examples/advanced-fields', label: 'Advanced Fields' },
      { href: '/examples/plain-text', label: 'Plain Text Editor' },
      { href: '/examples/validation', label: 'Validation' },
      { href: '/examples/constraints', label: 'Constraints' },
    ],
  },
  {
    title: 'LAYOUT',
    items: [
      { href: '/examples/conditional', label: 'Conditional' },
      { href: '/examples/watch', label: 'Watch & onChange' },
      { href: '/examples/multi-step', label: 'Multi-Step' },
      { href: '/examples/groups', label: 'Groups & Arrays' },
    ],
  },
  {
    title: 'FIELDS',
    items: [
      { href: '/examples/schedule', label: 'Schedule' },
      { href: '/examples/documents', label: 'Russian Documents' },
      { href: '/examples/credit-card', label: 'Credit Card' },
      { href: '/examples/signature', label: 'Signature' },
      { href: '/examples/survey-fields', label: 'Survey Fields' },
      { href: '/examples/table-editor', label: 'Table Editor' },
      { href: '/examples/data-grid', label: 'Data Grid' },
      { href: '/examples/matrix-choice', label: 'Matrix Choice' },
      { href: '/examples/create-option', label: 'Create Option' },
      { href: '/examples/select-search', label: 'Select Search' },
    ],
  },
  {
    title: 'GENERATION',
    items: [
      { href: '/examples/auto-fields', label: 'Auto Fields' },
      { href: '/examples/auto-fields-advanced', label: 'Auto Advanced' },
      { href: '/examples/templates', label: 'Form Templates' },
      { href: '/examples/conversational', label: 'Conversational' },
      { href: '/examples/mcp-demo', label: 'MCP Demo' },
      { href: '/examples/zenstack', label: 'ZenStack' },
    ],
  },
  {
    title: 'PATTERNS',
    items: [
      { href: '/examples/offline', label: 'Offline' },
      { href: '/examples/persistence', label: 'Persistence' },
      { href: '/examples/dirty-guard', label: 'Unsaved Changes Guard' },
      { href: '/examples/autosave', label: 'Autosave' },
      { href: '/examples/i18n', label: 'i18n' },
      { href: '/examples/security', label: 'Security' },
      { href: '/examples/captcha', label: 'CAPTCHA' },
      { href: '/examples/autofill', label: 'Smart Autofill' },
      { href: '/examples/edit-intent', label: 'EditIntent' },
      { href: '/examples/recipes', label: 'Recipes' },
    ],
  },
  {
    title: 'ADVANCED',
    items: [
      { href: '/examples/analytics', label: 'Analytics' },
      { href: '/examples/undo-redo', label: 'Undo/Redo' },
      { href: '/examples/server-errors', label: 'Server Errors' },
      { href: '/examples/readonly', label: 'ReadOnly View' },
      { href: '/examples/skeleton', label: 'Skeleton Loading' },
      { href: '/examples/theming', label: 'Theming' },
      { href: '/examples/calculated', label: 'Calculated Fields' },
      { href: '/examples/utility', label: 'Utility Components' },
      { href: '/examples/async-validation', label: 'Async Validation' },
      { href: '/examples/comparison', label: 'Comparison Diff' },
      { href: '/examples/depends-on', label: 'DependsOn' },
      { href: '/examples/debug-values', label: 'Debug Values' },
      { href: '/examples/testing-utilities', label: 'Testing Utilities' },
      { href: '/examples/url-prefill', label: 'URL Prefill' },
    ],
  },
]

function NavLink({ href, label, description }: { href: string; label: string; description?: string }) {
  const pathname = usePathname()
  const isActive = pathname === href || pathname.startsWith(`${href}/`)

  return (
    <Link
      asChild
      display="block"
      px={3}
      py={description ? 2 : 1.5}
      borderRadius="md"
      bg={isActive ? 'brand.muted' : 'transparent'}
      color={isActive ? 'brand.fg' : undefined}
      _hover={{ bg: 'brand.subtle' }}
    >
      <NextLink href={href} aria-current={isActive ? 'page' : undefined}>
        <Text fontWeight="medium" fontSize="sm">
          {label}
        </Text>
        {description && (
          <Text fontSize="xs" color="fg.muted">
            {description}
          </Text>
        )}
      </NextLink>
    </Link>
  )
}

export function Nav() {
  const pathname = usePathname()
  return (
    <>
      <Box hideFrom="md" borderBottomWidth="1px" p={4}>
        <details key={pathname}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>@letar/forms · Browse examples</summary>
          <Box pt={4}>
            <NavigationLinks />
          </Box>
        </details>
      </Box>
      <Box
        hideBelow="md"
        w="240px"
        h="100dvh"
        borderRightWidth="1px"
        p={4}
        position="fixed"
        top={0}
        left={0}
        overflowY="auto"
      >
        <NavigationLinks />
      </Box>
    </>
  )
}

function NavigationLinks() {
  return (
    <nav>
      <Heading size="md" mb={4}>
        <Link asChild color="inherit" _hover={{ textDecoration: 'none' }}>
          <NextLink href="/">@letar/forms</NextLink>
        </Link>
      </Heading>

      <Text fontSize="xs" fontWeight="bold" color="fg.muted" mb={2} px={3}>
        APP
      </Text>
      <Stack gap={1} mb={4}>
        {appPages.map((p) => <NavLink key={p.href} {...p} />)}
      </Stack>

      <Separator mb={4} />

      {exampleCategories.map((category) => (
        <Box key={category.title} mb={4}>
          <Text fontSize="xs" fontWeight="bold" color="fg.muted" mb={2} px={3}>
            {category.title}
          </Text>
          <Stack gap={0.5}>
            {category.items.map((ex) => <NavLink key={ex.href} {...ex} />)}
          </Stack>
        </Box>
      ))}

      <Separator my={4} />

      <Link
        href="https://github.com/kamiletar/letar/tree/main/apps/form-example"
        target="_blank"
        rel="noopener noreferrer"
        display="block"
        px={3}
        py={1.5}
        borderRadius="md"
        color="fg.muted"
        _hover={{ bg: 'brand.subtle', color: 'fg' }}
      >
        <HStack gap={1.5}>
          <LuGithub />
          <Text fontWeight="medium" fontSize="sm">
            GitHub
          </Text>
        </HStack>
      </Link>
    </nav>
  )
}
