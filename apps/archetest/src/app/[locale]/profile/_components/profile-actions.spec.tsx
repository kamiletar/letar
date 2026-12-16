import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { expect, it, vi } from 'vitest'
import en from '../../../../../messages/en.json'
import { ProfileActions } from './profile-actions'

const acknowledge = vi.hoisted(() => vi.fn())
vi.mock('../../_actions/quiz.action', () => ({ acknowledgeScoringNoticeAction: acknowledge }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ prefetch: _prefetch, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => <a {...props} />,
}))

it('позволяет повторить подтверждение и возвращает фокус на переход к тесту', async () => {
  acknowledge.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="en" messages={en}>
        <ProfileActions userId="fixture-owner" notice={['PAR']} />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  expect(acknowledge).not.toHaveBeenCalled()
  const copy = en.quiz.scoringUpdate
  fireEvent.click(screen.getByRole('button', { name: copy.acknowledge }))
  expect(await screen.findByText(copy.error)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: copy.acknowledge }))
  await waitFor(() => expect(screen.getByRole('link', { name: en.profilePage.test })).toHaveFocus())
  expect(acknowledge).toHaveBeenCalledTimes(2)
})
