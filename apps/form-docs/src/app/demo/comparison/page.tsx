'use client'

import { Box, Button, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { FormComparison } from '@letar/forms'
import { useState } from 'react'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    heading: 'Form comparison',
    description: 'Compare the values in two versions of the same form.',
    modes: { all: 'All fields', changed: 'Only changed', excluded: 'Exclude bio' },
    fields: { name: 'Name', email: 'Email', role: 'Role', bio: 'Bio' },
  },
  ru: {
    heading: 'Сравнение версий формы',
    description: 'Сравните значения в двух версиях одной формы.',
    modes: { all: 'Все поля', changed: 'Только изменения', excluded: 'Без поля «О себе»' },
    fields: { name: 'Имя', email: 'Электронная почта', role: 'Роль', bio: 'О себе' },
  },
}

const modes = ['all', 'changed', 'excluded'] as const
const original = { name: 'John Doe', email: 'john@old.com', role: 'user', bio: 'Developer' }
const current = { name: 'John Doe', email: 'john@new.com', role: 'admin', bio: 'Developer' }

function ComparisonDemo() {
  const copy = labels[useDemoLocale()]
  const [mode, setMode] = useState<(typeof modes)[number]>('all')

  return (
    <VStack gap={6} align="stretch" maxW="600px" mx="auto" py={8}>
      <Box>
        <Heading size="lg">{copy.heading}</Heading>
        <Text color="fg.muted" mt={2}>{copy.description}</Text>
      </Box>
      <HStack flexWrap="wrap">
        {modes.map((value) => (
          <Button
            key={value}
            type="button"
            aria-pressed={mode === value}
            variant={mode === value ? 'solid' : 'outline'}
            onClick={() => setMode(value)}
          >
            {copy.modes[value]}
          </Button>
        ))}
      </HStack>
      <FormComparison
        original={original}
        current={current}
        labels={copy.fields}
        onlyChanged={mode === 'changed'}
        exclude={mode === 'excluded' ? ['bio'] : []}
      />
    </VStack>
  )
}

export default function ComparisonDemoPage() {
  return (
    <DemoLocaleProvider>
      <ComparisonDemo />
    </DemoLocaleProvider>
  )
}
