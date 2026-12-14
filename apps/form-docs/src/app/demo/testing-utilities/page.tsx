'use client'

import { Box, Code, Heading, Stack, Text, VStack } from '@chakra-ui/react'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

export default function TestingUtilitiesDemoPage() {
  return (
    <DemoLocaleProvider>
      <Demo />
    </DemoLocaleProvider>
  )
}

function Demo() {
  const ru = useDemoLocale() === 'ru'

  return (
    <>
      <VStack gap={8} align="stretch" maxW="700px" mx="auto" py={8}>
        <Box>
          <Heading size="lg">{ru ? 'Тестирование форм' : 'Testing Utilities'}</Heading>
          <Text color="fg.muted" mt={2}>
            {ru
              ? 'Инструменты проверки форм с Vitest и @testing-library/react.'
              : 'Helpers for testing forms with Vitest and @testing-library/react.'}
          </Text>
        </Box>

        <Stack gap={6}>
          <Box>
            <Heading size="sm" mb={3}>{ru ? 'Установка' : 'Installation'}</Heading>
            <Code display="block" p={4} whiteSpace="pre-wrap" overflowWrap="anywhere">
              {`npm install -D vitest jsdom @testing-library/react @testing-library/user-event`}
            </Code>
          </Box>

          <Box>
            <Heading size="sm" mb={3}>{ru ? 'Базовая проверка' : 'Basic Test'}</Heading>
            <Code display="block" p={4} whiteSpace="pre-wrap" overflowWrap="anywhere" fontSize="sm">
              {`import { renderForm, fillField, submitForm } from '@letar/forms/testing'

it('submits contact form', async () => {
  const { onSubmit } = renderForm(ContactForm)

  await fillField('name', 'Ivan')
  await fillField('email', 'ivan@test.com')
  await submitForm()

  expect(onSubmit).toHaveBeenCalled()
})`}
            </Code>
          </Box>

          <Box>
            <Heading size="sm" mb={3}>{ru ? 'Проверка ошибок' : 'Validation Test'}</Heading>
            <Code display="block" p={4} whiteSpace="pre-wrap" overflowWrap="anywhere" fontSize="sm">
              {`import { renderForm, fillField, submitForm, expectFieldError } from '@letar/forms/testing'

it('shows validation errors', async () => {
  renderForm(ContactForm)

  await fillField('email', 'not-an-email')
  await submitForm()

  expectFieldError('email', 'Invalid email')
})`}
            </Code>
          </Box>

          <details>
            <summary style={{ cursor: 'pointer' }}>{ru ? 'Подробнее' : 'Details'}</summary>
            <Box>
              <Heading size="sm" mb={3}>{ru ? 'Доступные функции' : 'Available Helpers'}</Heading>
              <Code display="block" p={4} whiteSpace="pre-wrap" overflowWrap="anywhere" fontSize="sm">
                {`
renderForm(Component, options?)
TestWrapper

fillField(name, value)
submitForm(buttonText?)

expectFieldError(name, message)
expectNoFieldError(name)
expectFieldValue(name, value)

goToStep(step)
expectActiveStep(step)

addItem(listName?)
removeItem(index, listName?)
expectItemCount(listName, count)`}
              </Code>
            </Box>
          </details>
        </Stack>
      </VStack>
    </>
  )
}
