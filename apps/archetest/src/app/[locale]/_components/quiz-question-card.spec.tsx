import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../../messages/ru.json'
import { QuizQuestionCard } from './quiz-question-card'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Карточка вопроса', () => {
  it('показывает условия ответа отдельным абзацем под вопросом', () => {
    const question = 'Как часто вам трудно дождаться своей очереди?'
    const note = 'Вспомните последние полгода.'
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={messages}>
          <QuizQuestionCard
            scenario={`${question}\n\n${note}`}
            options={[{ text: 'Редко', originalIndex: 0 }]}
            questionNumber={1}
            onAnswer={vi.fn()}
            onSkip={vi.fn()}
            onNext={vi.fn()}
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    expect(screen.getByRole('heading', { name: question }).nextElementSibling).toBe(screen.getByText(note))
  })

  it('сначала показывает вопрос из старой порции, затем отношения, период и инструкцию пропуска', () => {
    const question =
      'Как часто при желанном для обоих сближении вам хочется отдалиться именно из-за возрастающей эмоциональной близости?'
    const context =
      'Вспомните одни безопасные близкие отношения, в которых вы хотите сохранять связь, и отвечайте о них.'
    const skip = 'Если таких ситуаций не было или ответить трудно, пропустите вопрос.'
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={messages}>
          <QuizQuestionCard
            scenario={`${context} За последние шесть месяцев ${question.replace('Как', 'как')} ${skip}`}
            options={[{ text: 'Редко', originalIndex: 0 }]}
            questionNumber={17}
            onAnswer={vi.fn()}
            onSkip={vi.fn()}
            onNext={vi.fn()}
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    expect(screen.getByRole('heading', { name: question }).nextElementSibling).toBe(
      screen.getByText(`${context} Учитывайте последние шесть месяцев. ${skip}`),
    )
  })

  it.each([false, true])('позволяет продолжить без повторного выбора, последний=%s', (last) => {
    vi.useFakeTimers()
    const onNext = vi.fn()
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={messages}>
          <QuizQuestionCard
            scenario="Восстановленный вопрос"
            options={[{ text: 'Сохранённый ответ', originalIndex: 0 }]}
            questionNumber={last ? 50 : 1}
            selectedOption={0}
            isLastQuestion={last}
            onAnswer={vi.fn()}
            onSkip={vi.fn()}
            onNext={onNext}
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    act(() => vi.advanceTimersByTime(1000))
    expect(onNext).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: last ? messages.quiz.finish : messages.quiz.next }))
    expect(onNext).toHaveBeenCalledOnce()
  })
})
