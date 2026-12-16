import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import messages from '../../../../messages/ru.json'
import { readPracticeBookmark, savePracticeBookmark } from '../_lib/practice-bookmark'
import SettingsPage from './page'

const mocks = vi.hoisted(() => ({ deleteData: vi.fn(), data: { user: { id: 'a', name: 'A' } } }))
vi.mock('@/lib/auth-client', () => ({ useSession: () => ({ data: mocks.data }) }))
vi.mock('@/i18n/navigation', () => ({ Link: () => null }))
vi.mock('../_actions/data-deletion.action', () => ({ deleteMyQuizDataAction: mocks.deleteData }))
vi.mock('../_actions/psychologist.action', () => ({
  getMyLinkedPsychologistsAction: vi.fn().mockResolvedValue({ data: [] }),
  linkPsychologistAction: vi.fn(),
  revokePsychologistAction: vi.fn(),
}))
vi.mock('./_components/psychologist-messages', () => ({ PsychologistMessages: () => null }))
vi.mock('./_components/results-tokens', () => ({ ResultsTokens: () => null }))

describe('закладка при удалении моих данных', () => {
  it.each([true, false])('очистка только после подтверждения сервера (%s)', async (saved) => {
    localStorage.clear()
    savePracticeBookmark('a', 'PAR', 0)
    savePracticeBookmark('b', 'PAR', 1)
    mocks.deleteData.mockResolvedValue(saved ? { deleted: 1 } : { error: 'failed' })
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={messages}>
          <SettingsPage />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: messages.settings.deleteData }))
    const dialog = within(await screen.findByRole('alertdialog'))
    fireEvent.click(dialog.getByRole('button', { name: messages.settings.deleteDataAction }))
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(Boolean(readPracticeBookmark('a'))).toBe(!saved)
    })
    expect(readPracticeBookmark('b')).not.toBeNull()
  })
})
