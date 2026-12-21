import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { AuthorPerspectives } from './author-perspectives'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))
afterEach(cleanup)

type Props = ComponentProps<typeof AuthorPerspectives>
const outgoing = { id: 'abcdef-1234', lines: ['Мне нужна тишина.\nНе пиши, я сам напишу.', 'Дай мне  время.'] }
const publication = { id: '123456-789', lines: ['Хочу поговорить сегодня.'] }
const shared = { status: 'read', publication, outgoing } as const

function example(props: Partial<Props> = {}, locale = 'ru') {
  return (
    <NextIntlClientProvider locale={locale} messages={{}}>
      <AuthorPerspectives kind="couple" host name="Мира" shared={shared} busy={false} onAgree={vi.fn()} {...props} />
    </NextIntlClientProvider>
  )
}

it('показывает только доступные слова без пересказа и сохраняет цвета при смене зрителя', () => {
  const { container, rerender } = render(example({ shared: { ...shared, publication: null } }))
  const authors = () => container.querySelectorAll('[data-author]')
  expect(authors()).toHaveLength(1)
  expect(authors()[0].matches('[data-author="mine"].hz-self')).toBe(true)
  expect(Array.from(authors()[0].querySelectorAll('blockquote p'), (p) => p.textContent)).toEqual(outgoing.lines)
  expect(authors()[0].textContent).toContain('abcdef')
  expect(container.textContent).not.toContain(outgoing.id)
  expect(container.textContent).not.toContain(publication.lines[0])
  rerender(example({ host: false, name: 'Илья', shared: { ...shared, publication: outgoing, outgoing: null } }))
  expect(authors()).toHaveLength(1)
  expect(authors()[0].matches('[data-author="theirs"].hz-self')).toBe(true)
  expect(authors()[0].textContent).toContain('Илья')
  rerender(example())
  expect(authors()).toHaveLength(2)
  expect(container.textContent).toContain(publication.lines[0])
  expect(container.textContent).toContain('Если просьбы расходятся')
  rerender(example({ shared: { ...shared, outgoing: null } }))
  expect(container.textContent).not.toContain('Если просьбы расходятся')
  expect(container.textContent).not.toContain('abcdef')
  expect(container.textContent).not.toContain(outgoing.lines[0])
  rerender(example({ shared: { status: 'read', outgoing: null, publication: null } }))
  expect(container.querySelector('[data-instruction-shared]')).toBeNull()
  expect(container.textContent).toBe('')
})

it.each(['ru', 'en'])('меняет пример и реплики для пяти тем, сохраняя границу паузы (%s)', (locale) => {
  const { container, rerender } = render(example({}, locale))
  const scenes = new Set<string | null>()
  const replies = new Set<string | null>()
  const proposals = new Set<string | null>()
  for (const kind of ['couple', 'friends', 'work', 'family', 'home'] as const) {
    rerender(example({ kind }, locale))
    scenes.add(container.querySelector('[data-scene]')!.textContent)
    const voices = container.querySelectorAll('#words .hz-quote')
    expect(voices).toHaveLength(2)
    voices.forEach((voice) => replies.add(voice.textContent))
    const proposal = container.querySelector('[data-plan="pause-v1"] .hz-copy')!.textContent
    expect(proposal).toContain(locale === 'ru' ? 'первым выходит на связь' : 'reaches out first')
    proposals.add(proposal)
    expect(container.textContent).toContain(outgoing.lines[0])
  }
  expect(scenes.size).toBe(5)
  expect(replies.size).toBe(10)
  expect(proposals.size).toBe(1)
})

it('не приписывает согласие за другого и позволяет отозвать своё', () => {
  const onAgree = vi.fn()
  const step = (mine: boolean, theirs: boolean, busy = false) =>
    example({ shared: { ...shared, plan: { mine, theirs } }, onAgree, busy })
  const { rerender } = render(step(false, true))
  expect(screen.getByRole('status').textContent).toContain('только Мира')
  fireEvent.click(screen.getByRole('button', { name: 'Принять предложение' }))
  expect(onAgree).toHaveBeenCalledWith(true)
  rerender(step(false, true, true))
  const button = screen.getByRole('button')
  expect(button.hasAttribute('disabled')).toBe(true)
  fireEvent.click(button)
  expect(onAgree).toHaveBeenCalledTimes(1)
  rerender(step(true, true))
  expect(screen.getByRole('status').textContent).toBe('Вы оба согласились.')
  fireEvent.click(screen.getByRole('button', { name: 'Отозвать согласие' }))
  expect(onAgree).toHaveBeenLastCalledWith(false)
  rerender(step(true, false))
  expect(screen.getByRole('status').textContent).toContain('Только вы')
  rerender(step(false, false))
  expect(screen.getByRole('status').textContent).toBe('Пока это только предложение.')
  expect(screen.getByRole('button', { name: 'Принять предложение' })).toBeTruthy()
})

it('при замене публикации показывает новый текст и решение только для этой версии', () => {
  const { container, rerender } = render(example({ shared: { ...shared, plan: { mine: true, theirs: true } } }, 'en'))
  expect(screen.getByRole('button', { name: 'Withdraw consent' })).toBeTruthy()
  const next = { id: '654321-987', lines: ['Please stop here.'] }
  rerender(example({ shared: { ...shared, publication: next } }, 'en'))
  expect(container.textContent).toContain(next.lines[0])
  expect(container.textContent).not.toContain(publication.lines[0])
  expect(container.textContent).not.toContain('123456')
  expect(screen.getByRole('status').textContent).toBe('This is only a proposal.')
  expect(screen.getByRole('button', { name: 'Accept proposal' })).toBeTruthy()
})
