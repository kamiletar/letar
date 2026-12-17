import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import SettingsPage from '../settings/page'
import { PsychologistLinkBlock } from './psychologist-link-block'

const mocks = vi.hoisted(() => ({
  session: { user: { id: 'preview-user', name: 'Preview' } },
  list: vi.fn(),
  link: vi.fn(),
  revoke: vi.fn(),
}))
vi.mock('@/lib/auth-client', () => ({ useSession: () => ({ data: mocks.session }) }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}))
vi.mock('../_actions/data-deletion.action', () => ({ deleteMyQuizDataAction: vi.fn() }))
vi.mock('../_actions/psychologist.action', () => ({
  getMyLinkedPsychologistsAction: mocks.list,
  linkPsychologistAction: mocks.link,
  revokePsychologistAction: mocks.revoke,
}))
vi.mock('../settings/_components/psychologist-messages', () => ({ PsychologistMessages: () => null }))
vi.mock('../settings/_components/results-tokens', () => ({ ResultsTokens: () => null }))

function renderEntry(locale: 'ru' | 'en', settings: boolean) {
  const messages = locale === 'ru' ? ru : en
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        {settings ? <SettingsPage /> : <PsychologistLinkBlock />}
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  return messages
}

describe('предпросмотр доступа психолога', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.list.mockResolvedValue({ data: [] })
  })

  it('проверяет email и оставляет ошибку вместо подтверждения при сбое', async () => {
    const messages = renderEntry('en', true)
    const email = screen.getByRole('textbox', { name: messages.settings.psychologistEmail })
    const trigger = screen.getByRole('button', { name: messages.settings.link })
    fireEvent.change(email, { target: { value: 'bad-address' } })
    fireEvent.click(trigger)
    expect(screen.getByText('Check the psychologist’s email address.')).toBeVisible()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(mocks.link).not.toHaveBeenCalled()
    fireEvent.change(email, { target: { value: 'preview@example.test' } })
    fireEvent.click(trigger)
    mocks.link.mockRejectedValue(new Error('offline'))
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Confirm access' }))
    expect(await screen.findByText("Couldn't grant access. Try again.")).toBeVisible()
    expect(screen.queryByText(/Access granted to/)).not.toBeInTheDocument()
  })

  it('показывает статус отзыва и освобождает фокус после удаления строки', async () => {
    mocks.list.mockResolvedValue({
      data: [{
        id: 'preview-link',
        status: 'ACTIVE',
        psychologist: { name: 'Sample professional', email: 'preview@example.test' },
      }],
    })
    mocks.revoke.mockResolvedValue({ success: true })
    const messages = renderEntry('en', true)
    const revoke = await screen.findByRole('button', { name: messages.settings.revoke })
    revoke.focus()
    fireEvent.click(revoke)
    const dialog = within(await screen.findByRole('dialog'))
    fireEvent.click(dialog.getByRole('button', { name: messages.settings.revokeAction }))
    expect(mocks.revoke).toHaveBeenCalledExactlyOnceWith('preview-link')
    expect(await screen.findByText('Access revoked.')).toBeVisible()
    expect(screen.queryByRole('button', { name: messages.settings.revoke })).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('heading', { name: messages.settings.myPsychologist })).toHaveFocus())
  })

  it('возвращает фокус в email при редактировании до установки начального фокуса диалога', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
    try {
      const messages = renderEntry('en', false)
      const email = screen.getByRole('textbox', { name: messages.settings.psychologistEmail })
      const trigger = screen.getByRole('button', { name: messages.settings.link })
      fireEvent.change(email, { target: { value: 'preview@example.test' } })
      trigger.focus()
      fireEvent.click(trigger)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(16)
      })
      const dialog = within(screen.getByRole('dialog'))
      expect(dialog.getByRole('button', { name: messages.settings.cancel })).not.toHaveFocus()

      fireEvent.click(dialog.getByRole('button', { name: 'Edit' }))
      await act(async () => {
        await vi.runAllTimersAsync()
      })
      expect(email).toHaveFocus()
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([['ru', false], ['en', true]] as const)('%s: показывает один объём, отменяет и редактирует адрес', async (
    locale,
    settings,
  ) => {
    const messages = renderEntry(locale, settings)
    const email = screen.getByRole('textbox', { name: messages.settings.psychologistEmail })
    const trigger = screen.getByRole('button', { name: messages.settings.link })
    fireEvent.change(email, { target: { value: 'first@example.test' } })
    trigger.focus()
    fireEvent.click(trigger)
    let dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText(messages.settings.whatSees)).toBeVisible()
    expect(dialog.getByText('first@example.test')).toBeVisible()
    fireEvent.click(dialog.getByRole('button', { name: messages.settings.cancel }))
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(mocks.link).not.toHaveBeenCalled()
    fireEvent.click(trigger)
    dialog = within(await screen.findByRole('dialog'))
    fireEvent.click(dialog.getByRole('button', { name: locale === 'ru' ? 'Изменить' : 'Edit' }))
    await waitFor(() => expect(email).toHaveFocus())
    fireEvent.change(email, { target: { value: 'second@example.test' } })
    expect(mocks.link).not.toHaveBeenCalled()
    fireEvent.click(trigger)
    dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText('second@example.test')).toBeVisible()
    mocks.link.mockResolvedValue({ data: { psychologistName: 'Sample professional' } })
    const confirm = dialog.getByRole('button', { name: locale === 'ru' ? 'Подтвердить доступ' : 'Confirm access' })
    fireEvent.click(confirm)
    fireEvent.click(confirm)
    expect(mocks.link).toHaveBeenCalledExactlyOnceWith({ email: 'second@example.test' })
    expect(await screen.findByText(/Sample professional/)).toBeVisible()
  })
})
