import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../../messages/ru.json'
import { QuizQuestionCard } from './quiz-question-card'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Карточка вопроса', () => {
  it('отменяет отложенный переход и даёт исправить ответ в ручном режиме', async () => {
    vi.useFakeTimers()
    const onNext = vi.fn()
    const onAnswer = vi.fn()
    function CardWithMode() {
      const [autoAdvance, setAutoAdvance] = useState(true)
      const [selected, setSelected] = useState<number>()
      return (
        <QuizQuestionCard
          scenario="Вопрос"
          options={[{ text: 'Первый', originalIndex: 0 }, { text: 'Второй', originalIndex: 1 }]}
          autoAdvance={autoAdvance}
          onAutoAdvanceChange={setAutoAdvance}
          selectedOption={selected}
          onAnswer={(index) => {
            setSelected(index)
            onAnswer(index)
          }}
          onSkip={vi.fn()}
          onNext={onNext}
        />
      )
    }

    const view = render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={messages}>
          <CardWithMode />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Первый' }))
    const autoAdvance = screen.getByRole('switch', { name: 'Автопереход' })
    await act(async () => {
      fireEvent.click(autoAdvance)
    })
    expect(autoAdvance).not.toBeChecked()
    act(() => vi.advanceTimersByTime(1000))
    expect(onNext).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Второй' }))
    act(() => vi.advanceTimersByTime(1000))
    expect(onAnswer).toHaveBeenLastCalledWith(1)
    expect(onNext).not.toHaveBeenCalled()
    expect(screen.getAllByRole('button', { name: messages.quiz.next })).toHaveLength(1)
    await act(async () => {
      fireEvent.click(autoAdvance)
    })
    expect(autoAdvance).toBeChecked()
    act(() => vi.advanceTimersByTime(1000))
    expect(onNext).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Первый' }))
    act(() => vi.advanceTimersByTime(399))
    expect(onNext).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(onNext).toHaveBeenCalledOnce()

    fireEvent.click(screen.getByRole('button', { name: 'Второй' }))
    view.unmount()
    act(() => vi.advanceTimersByTime(1000))
    expect(onNext).toHaveBeenCalledOnce()
  })

  it('фокусирует новый заголовок и сохраняет фокус при изменении ответа', () => {
    function view(id: number, selectedOption?: number) {
      return (
        <ChakraProvider value={defaultSystem}>
          <NextIntlClientProvider locale="ru" messages={messages}>
            <QuizQuestionCard
              key={id}
              scenario={`Сценарий ${id}`}
              options={[{ text: 'Вариант', originalIndex: 0 }]}
              selectedOption={selectedOption}
              onAnswer={vi.fn()}
              onSkip={vi.fn()}
              onNext={vi.fn()}
            />
          </NextIntlClientProvider>
        </ChakraProvider>
      )
    }

    const { rerender } = render(view(1))
    expect(screen.getByRole('heading', { level: 1, name: 'Сценарий 1' })).toHaveFocus()
    expect(screen.getByRole('group', { name: 'Сценарий 1' })).toContainElement(screen.getByTestId('quiz-option'))
    const option = screen.getByRole('button', { name: 'Вариант' })
    option.focus()
    rerender(view(1, 0))
    expect(option).toHaveFocus()
    expect(option).toHaveAttribute('aria-pressed', 'true')

    rerender(view(2))
    expect(screen.getByRole('heading', { name: 'Сценарий 2' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Вариант' })).toHaveAttribute('aria-pressed', 'false')
  })

  it.each([false, true])('откладывает нерешённый вопрос до последнего, последний=%s', (last) => {
    const onNext = vi.fn()
    const onSkip = vi.fn()
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={messages}>
          <QuizQuestionCard
            scenario="Новый вопрос"
            options={[{ text: 'Один ответ', originalIndex: 0 }]}
            isLastQuestion={last}
            onAnswer={vi.fn()}
            onSkip={onSkip}
            onNext={onNext}
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const advance = screen.getByRole('button', { name: last ? messages.quiz.finish : messages.quiz.deferQuestion })
    if (last) {
      expect(advance).toBeDisabled()
    } else {
      fireEvent.click(advance)
      expect(onNext).toHaveBeenCalledOnce()
    }
    expect(onSkip).not.toHaveBeenCalled()
  })

  it('показывает условия ответа отдельным абзацем под вопросом', () => {
    const question = 'Как часто вам трудно дождаться своей очереди?'
    const note = 'Вспомните последние полгода.'
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={messages}>
          <QuizQuestionCard
            scenario={`${question}\n\n${note}`}
            options={[{ text: 'Редко', originalIndex: 0 }]}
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
