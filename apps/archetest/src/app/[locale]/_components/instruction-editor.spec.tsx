import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { instructionAction } from '../_actions/instruction.action'
import { buildInstructionDraft } from '../_lib/instruction-draft'
import { InstructionEditor } from './instruction-editor'

afterEach(cleanup)
it('при восстановлении проверяет основание именно выбранной версии и сохраняет исключение при правке', async () => {
  const draft = buildInstructionDraft({
    scores: {},
    relevantCounts: {},
    confidence: {},
    bankVersion: 4,
    scoringVersion: 2,
  }, 'ru')
  vi.mocked(instructionAction).mockResolvedValueOnce({
    status: 'list',
    contacts: [],
    revisions: [
      { id: 'latest', createdAt: 25, signature: draft.signature, decisions: {} },
      {
        id: 'older',
        createdAt: 12,
        signature: '1.1.12123456',
        decisions: { reply: { status: 'edited', text: 'Моя строка', included: false } },
      },
    ],
  })
  render(<InstructionEditor lang="ru" owner="first" source="session" draft={draft} />)
  fireEvent.click(screen.getByRole('button', { name: 'Составить инструкцию' }))
  fireEvent.click(await screen.findByText(/Личные версии/))
  fireEvent.click(screen.getByText('Восстановить'))
  expect(screen.getByText(/Профиль изменился/)).toBeVisible()
  const line = screen.getByText('Моя строка').closest('section')!
  fireEvent.click(within(line).getByRole('button', { name: 'Изменить' }))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Пока оставлю для себя.' } })
  fireEvent.click(screen.getByText('Готово'))
  expect(screen.getByRole('button', { name: 'Предпросмотр' })).toBeDisabled()
})
vi.mock('../_actions/instruction.action', () => ({
  instructionAction: vi.fn(async () => ({ status: 'list', revisions: [], contacts: [] })),
}))

it('после пересчёта профиль объясняет новые ответы, публикация требует пересмотра версии', async () => {
  const draft = (score: number) =>
    buildInstructionDraft({
      scores: { AVD: score },
      relevantCounts: { AVD: 23 },
      confidence: { AVD: 'moderate' },
      bankVersion: 4,
      scoringVersion: 2,
    }, 'ru')
  const original = draft(71)
  const text = 'Если мне нужна пауза, я покажу это жестом.'
  vi.mocked(instructionAction).mockResolvedValueOnce({
    status: 'list',
    contacts: [],
    revisions: [{
      id: '1',
      createdAt: 50,
      decisions: { reply: { status: 'edited', text } },
      signature: original.signature,
    }],
  })
  const view = (score: number) => <InstructionEditor lang="ru" owner="user" source="session" draft={draft(score)} />
  const { rerender } = render(view(71))
  fireEvent.click(screen.getByRole('button', { name: 'Составить инструкцию' }))
  expect(await screen.findByText(text)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Сохранить версию' })).toBeDisabled()
  rerender(view(49))
  expect(screen.getByText(/Профиль изменился/)).toBeVisible()
  expect(screen.getByText(text)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Сохранить версию' })).toBeEnabled()
})

it.each(['ru', 'en'] as const)(
  'сохраняет авторскую редакцию при пересборке, разделяет адресатов и владельцев (%s)',
  async (lang) => {
    const ru = lang === 'ru'
    const display = (owner: string, count = 25) => (
      <InstructionEditor
        owner={owner}
        lang={lang}
        source="cumulative"
        draft={buildInstructionDraft({
          scores: { AVD: 76, SZD: 55 },
          relevantCounts: { AVD: count, SZD: 26 },
          confidence: { AVD: 'moderate', SZD: 'moderate' },
          bankVersion: 4,
          scoringVersion: 2,
        }, lang)}
      />
    )
    const view = render(display('first'))
    const ready = () =>
      waitFor(() => expect(screen.getAllByRole('button', { name: ru ? 'Изменить' : 'Edit' })[0]).toBeEnabled())
    const click = (name: string) => fireEvent.click(screen.getAllByRole('button', { name })[0])
    click(ru ? 'Составить инструкцию' : 'Write my guide')
    await ready()
    click(ru ? 'Изменить' : 'Edit')
    const value = ru ? 'Иногда я понимаю это позже.' : 'Sometimes I only realise later.'
    fireEvent.change(screen.getByRole('textbox'), { target: { value } })
    click(ru ? 'Готово' : 'Done')
    fireEvent.click(screen.getAllByRole('button', { name: ru ? 'Не про меня' : 'Not like me' })[1])
    view.rerender(display('first', 28))
    expect(screen.getByText(value)).toBeTruthy()
    expect(screen.getByText(ru ? 'Отклонено' : 'Dismissed')).toBeTruthy()
    click(ru ? 'Предпросмотр' : 'Preview')
    expect(document.querySelector('[data-instruction-reader]')?.textContent).toBe(value)
    expect(document.body.textContent).not.toMatch(/AVD|SZD|ALX|Банк v|Bank v/)
    click(ru ? 'К правкам' : 'Back to editing')
    await ready()
    click(ru ? 'Коллеге' : 'Colleague')
    await ready()
    expect(screen.queryByText(value)).toBeNull()
    click(ru ? 'Близкому' : 'Loved one')
    click(ru ? 'Изменить' : 'Edit')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Uncommitted' } })
    click(ru ? 'Отмена' : 'Cancel')
    expect(screen.getByText(value)).toBeTruthy()
    view.rerender(display('next'))
    expect(screen.queryByText(value)).toBeNull()
    click(ru ? 'Составить инструкцию' : 'Write my guide')
    await ready()
    expect(screen.queryByText(value)).toBeNull()
    expect(screen.queryByText(ru ? 'Отклонено' : 'Dismissed')).toBeNull()
  },
)
