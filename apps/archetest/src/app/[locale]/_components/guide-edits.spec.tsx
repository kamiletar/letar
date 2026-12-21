import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { GuideChapter } from '../_lib/guide-book'
import { guideSnapshot } from '../_lib/guide-edits'
import type { InstructionResponse } from '../_lib/instruction-store'
import { GuideRevisionControls, useGuideEdits } from './guide-edits'
import { instructionRequest } from './instruction-history'

vi.mock('./instruction-history', () => ({ instructionRequest: vi.fn() }))
afterEach(cleanup)
beforeEach(() => {
  vi.mocked(instructionRequest).mockReset()
  sessionStorage.clear()
})
const scope = { lang: 'ru', source: 'cumulative', owner: null, audience: 'self' } as const

it('сохраняет свои слова и скрытые темы внутри одной редакции при переключении', async () => {
  const { result, rerender } = renderHook(
    ({ audience }: { audience: 'self' | 'work' }) => useGuideEdits({ ...scope, audience }),
    { initialProps: { audience: 'self' } },
  )
  await waitFor(() => expect(result.current.ready).toBe(true))
  act(() => {
    result.current.setText('quiet', 'Личная фраза')
    result.current.hide('quiet')
  })
  rerender({ audience: 'work' })
  expect(result.current.authorWords).toEqual([])
  expect(result.current.hidden).toEqual([])
  rerender({ audience: 'self' })
  expect(result.current.authorWords[0]?.text).toBe('Личная фраза')
  expect(result.current.hidden).toEqual(['quiet'])
  act(() => result.current.restore('quiet'))
  expect(result.current.hidden).toEqual([])
})

it('сбрасывает аккаунт сразу и игнорирует запоздавшее чтение другого владельца', async () => {
  let finish!: (v: InstructionResponse) => void
  vi.mocked(instructionRequest).mockImplementationOnce(() =>
    new Promise((resolve) => {
      finish = resolve
    })
  )
    .mockResolvedValue({ status: 'guideList', versions: [], contacts: [] })
  const { result, rerender } = renderHook(({ owner }) => useGuideEdits({ ...scope, owner }), {
    initialProps: { owner: 'first' },
  })
  rerender({ owner: 'second' })
  await waitFor(() => expect(result.current.ready).toBe(true))
  await act(async () => finish({ status: 'changedAccount', success: false, error: 'changedAccount' }))
  expect(result.current.locked).toBe(false)
  expect(result.current.authorWords).toEqual([])
  act(() => result.current.setText('quiet', 'Второй владелец'))
  rerender({ owner: 'first' })
  expect(result.current.authorWords).toEqual([])
})

it('возвращает гостевые слова в пределах вкладки и удаляет при входе, в том числе после перемонтирования', async () => {
  const view = (owner: string | null) => renderHook(() => useGuideEdits({ ...scope, owner }))
  const first = view(null)
  await waitFor(() => expect(first.result.current.ready).toBe(true))
  act(() => first.result.current.setText('quiet', 'Только в этой вкладке'))
  first.unmount()
  const next = view(null)
  await waitFor(() => expect(next.result.current.authorWords[0]?.text).toBe('Только в этой вкладке'))
  next.unmount()
  vi.mocked(instructionRequest).mockResolvedValue({ status: 'guideList', contacts: [], versions: [] })
  const signed = view('signed-in')
  await waitFor(() => expect(signed.result.current.ready).toBe(true))
  expect(signed.result.current.authorWords).toEqual([])
  signed.unmount()
  const after = view(null)
  await waitFor(() => expect(after.result.current.ready).toBe(true))
  expect(after.result.current.authorWords).toEqual([])
})

const chapter: GuideChapter = {
  id: 'quiet',
  codes: ['SZD'],
  title: 'Уединение',
  observation: 'Могу побыть один.',
  strength: 'Силы',
  risk: 'Риск',
  action: 'Действие',
  request: 'Просьба',
  reply: 'Ответ',
  tentative: true,
  basis: [],
  authorText: 'Встречу можно перенести.',
}

it('ответ на сохранение прежнего аккаунта не попадает в новый, а сбой сессии скрывает текущие черновики', async () => {
  vi.mocked(instructionRequest).mockResolvedValue({ status: 'guideList', versions: [], contacts: [] })
  const { result, rerender } = renderHook(({ owner }) => useGuideEdits({ ...scope, owner }), {
    initialProps: { owner: 'first' },
  })
  await waitFor(() => expect(result.current.ready).toBe(true))
  act(() => result.current.setText('quiet', 'Первый аккаунт'))
  let finish!: (response: InstructionResponse) => void
  vi.mocked(instructionRequest).mockImplementationOnce(() =>
    new Promise((resolve) => {
      finish = resolve
    })
  )
  act(() => {
    void result.current.save([])
  })
  rerender({ owner: 'second' })
  await waitFor(() => expect(result.current.ready).toBe(true))
  await act(async () =>
    finish({
      status: 'guideSaved',
      version: {
        id: 'private',
        createdAt: 12,
        changes: { text: { quiet: 'Первый аккаунт' }, hidden: [] },
        snapshot: [],
      },
    })
  )
  expect(result.current.state.versions).toEqual([])
  act(() => result.current.setText('quiet', 'Второй аккаунт'))
  vi.mocked(instructionRequest).mockResolvedValueOnce({
    status: 'changedAccount',
    success: false,
    error: 'changedAccount',
  })
  await act(async () => {
    await result.current.save([])
  })
  expect(result.current.locked).toBe(true)
  expect(result.current.authorWords).toEqual([])
  expect(result.current.state.versions).toEqual([])
})

it('собирает внешние строки из видимых глав и авторской замены без оснований и частной истории', () => {
  const chapters = [chapter, { ...chapter, id: 'boundaries', authorText: 'Скрыто' }, {
    ...chapter,
    id: 'period',
    authorText: 'Личный период',
  }]
  expect(guideSnapshot(chapters, 'work', ['boundaries'])).toEqual([{
    topic: 'quiet',
    lines: ['Уединение', 'Встречу можно перенести.'],
  }])
})

it('передаёт контактной версии ровно просмотренный текст, обновление профиля сбрасывает предпросмотр', async () => {
  const contact = { roomId: 'room', code: 'code', version: 1, name: 'Тестовый контакт', outgoing: null }
  const draft = {
    changes: { text: { quiet: chapter.authorText! }, hidden: [] },
    snapshot: guideSnapshot([chapter], 'close', []),
  }
  vi.mocked(instructionRequest).mockResolvedValue({
    status: 'guideList',
    contacts: [contact],
    versions: [{ ...draft, id: 'saved', createdAt: 100 }],
  })
  function View({ title }: { title: string }) {
    const edits = useGuideEdits({ ...scope, owner: 'author', audience: 'close' })
    return <GuideRevisionControls edits={edits} chapters={[{ ...chapter, title }]} />
  }
  const { rerender } = render(<View title={chapter.title} />)
  fireEvent.change(await screen.findByRole('combobox'), { target: { value: 'room' } })
  expect(screen.queryByRole('button', { name: /Открыть этот текст/ })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Предпросмотр для контакта' }))
  expect(screen.getByRole('button', { name: /Открыть этот текст/ })).toBeEnabled()
  expect(vi.mocked(instructionRequest).mock.calls.every(([req]) => req.op === 'guideList')).toBe(true)
  rerender(<View title="Новый заголовок" />)
  expect(screen.queryByRole('button', { name: /Открыть этот текст/ })).toBeNull()
  rerender(<View title={chapter.title} />)
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'room' } })
  fireEvent.click(screen.getByRole('button', { name: 'Предпросмотр для контакта' }))
  vi.mocked(instructionRequest).mockResolvedValueOnce({
    status: 'published',
    outgoing: { id: 'publication', revisionId: 'saved', lines: draft.snapshot[0]!.lines },
  })
  fireEvent.click(screen.getByRole('button', { name: /Открыть этот текст/ }))
  await waitFor(() =>
    expect(instructionRequest).toHaveBeenCalledWith({
      op: 'publish',
      viewer: 'author',
      roomId: 'room',
      version: 1,
      revisionId: 'saved',
      expectedId: null,
    })
  )
})
