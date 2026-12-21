import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider, useLocale } from 'next-intl'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import enMessages from '../../../../messages/en.json'
import ruMessages from '../../../../messages/ru.json'
import { DISCLAIMER_CONSENT_KEY } from '../_data/disclaimer'
import { getGrowthPractices } from '../_data/growth-practices'
import { QuizIntro } from './quiz-intro'

vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={(useLocale() === 'en' ? '/en' : '') + href}>{children}</a>
  ),
}))
vi.mock('@letar/ui', () => ({ StickyActionBar: ({ children }: { children: ReactNode }) => <div>{children}</div> }))
vi.mock('../_actions/disclaimer.action', () => ({ acceptDisclaimerAction: vi.fn().mockResolvedValue(null) }))
vi.mock('./legacy-express-result', () => ({ LegacyExpressResult: () => null }))

function renderIntro(
  locale: 'ru' | 'en',
  isAuthenticated = false,
  userId?: string,
  state?: Partial<
    Pick<React.ComponentProps<typeof QuizIntro>, 'bankUnavailable' | 'invalidDraft' | 'progress' | 'questionCount'>
  >,
) {
  const onStart = vi.fn()
  const view = render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={locale === 'ru' ? ruMessages : enMessages}>
        <QuizIntro
          onStart={onStart}
          isAuthenticated={isAuthenticated}
          userId={userId}
          questionCount={37}
          initialDisclaimerAccepted={isAuthenticated}
          {...state}
        />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  return Object.assign(onStart, { unmount: view.unmount })
}

describe('первый экран теста', () => {
  it('при подтверждённом нуле ведёт к примеру без согласия на новую порцию', () => {
    localStorage.clear()
    const onStart = renderIntro('ru', false, undefined, { questionCount: 0 })
    expect(screen.getByText(ruMessages.quiz.intro.allAnswered)).toBeVisible()
    expect(screen.getByRole('link', { name: ruMessages.quiz.intro.exampleLink })).toHaveAttribute('href', '/example')
    expect(screen.queryByRole('button', { name: ruMessages.quiz.start })).not.toBeInTheDocument()
    expect(screen.queryByTestId('disclaimer-consent-checkbox')).not.toBeInTheDocument()
    expect(onStart).not.toHaveBeenCalled()
  })

  it.each(
    [
      [
        'ru',
        'Новая порция временно недоступна. Сохранённую порцию можно продолжить.',
        'Загрузить вопросы ещё раз',
        'Сохранённую порцию не удалось открыть. Можно удалить её и начать заново.',
        'Удалить черновик и начать заново',
        'Ответить на обновлённые вопросы',
      ],
      [
        'en',
        'A new batch is temporarily unavailable. You can still resume a saved batch.',
        'Try loading questions again',
        'We couldn’t open the saved batch. You can delete the draft and start again.',
        'Delete draft and start again',
        'Answer updated questions',
      ],
    ] as const,
  )('локализует состояния выдачи порции и черновика на %s', (locale, unavailable, retry, invalid, discard, updated) => {
    const blocked = renderIntro(locale, true, undefined, { bankUnavailable: true })
    expect(screen.getByText(unavailable)).toBeVisible()
    expect(screen.getByRole('button', { name: retry })).toBeEnabled()
    blocked.unmount()

    const draft = renderIntro(locale, true, undefined, { invalidDraft: true })
    expect(screen.getByText(invalid)).toBeVisible()
    expect(screen.getByRole('button', { name: discard })).toBeEnabled()
    draft.unmount()

    renderIntro(locale, true, undefined, {
      progress: {
        totalAnswered: 100,
        totalSkipped: 0,
        totalQuestions: 100,
        coveragePercent: 100,
        availableCount: 1,
        hasOnlyUpdatedQuestions: true,
        sessionsCount: 1,
        cumulativeScores: null,
        averagedScores: null,
      },
    })
    expect(screen.getByRole('button', { name: updated })).toBeEnabled()
    expect(screen.getByText((locale === 'ru' ? ruMessages : enMessages).quiz.intro.updatedAvailable)).toBeVisible()
  })

  it('показывает локализованную закладку только владельцу и удаляет её', async () => {
    localStorage.clear()
    const key = 'archetest-practice-bookmark:account-a'
    localStorage.setItem(key, JSON.stringify({ version: 1, code: 'PAR', index: 0 }))
    const practice = getGrowthPractices('PAR')[0]!
    const ru = renderIntro('ru', true, 'account-a')
    expect(screen.queryByText(practice.text)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'К моей практике' }))
    expect(await screen.findByText(practice.text)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: ruMessages.practiceBookmark.helped }))
    expect(screen.getByText(ruMessages.practiceBookmark.next.helped)).toBeVisible()
    ru.unmount()
    const other = renderIntro('ru', true, 'account-b')
    expect(screen.queryByRole('button', { name: 'К моей практике' })).not.toBeInTheDocument()
    expect(screen.queryByText(practice.text)).not.toBeInTheDocument()
    other.unmount()
    const guest = renderIntro('ru', false, 'account-a')
    expect(screen.queryByRole('button', { name: 'К моей практике' })).not.toBeInTheDocument()
    expect(screen.queryByText(practice.text)).not.toBeInTheDocument()
    guest.unmount()
    renderIntro('en', true, 'account-a')
    fireEvent.click(screen.getByRole('button', { name: 'Open my practice' }))
    expect(await screen.findByText(practice.textEn)).toBeVisible()
    expect(screen.getByText(enMessages.practiceBookmark.next.helped)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Remove bookmark' }))
    expect(localStorage.getItem(key)).toBeNull()
    expect(screen.queryByText(practice.textEn)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open my practice' })).not.toBeInTheDocument()
  })

  it('показывает размер порции, ссылку на пример и не принимает согласие при чтении', () => {
    localStorage.clear()
    const onStart = renderIntro('ru')
    expect(screen.getByRole('heading', { name: 'Перед началом теста' })).toBeVisible()
    expect(screen.getByText('37 вопросов · 10–15 минут · можно без регистрации')).toBeVisible()
    const start = screen.getByRole('button', { name: /начать тест/i })
    const details = screen.getByRole('button', { name: ruMessages.disclaimer.learnMore })
    expect(details).toHaveAttribute('aria-haspopup', 'dialog')
    expect(screen.getByRole('link', { name: 'Пример результата' })).toHaveAttribute('href', '/example')
    expect(start).toBeDisabled()
    expect(localStorage.getItem(DISCLAIMER_CONSENT_KEY)).toBeNull()
    expect(onStart).not.toHaveBeenCalled()
  })

  it('локализует ссылки на пример и профиль владельца', () => {
    localStorage.clear()
    const onStart = renderIntro('en', true)
    expect(screen.getByText('37 questions · 10–15 minutes')).toBeVisible()
    expect(screen.queryByText(/no sign-up/i)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Example result' })).toHaveAttribute('href', '/en/example')
    expect(screen.getByRole('link', { name: 'My Profile' })).toHaveAttribute('href', '/en/profile')
    fireEvent.click(screen.getByRole('button', { name: 'Start Test' }))
    expect(onStart).toHaveBeenCalledOnce()
  })
})
