'use client'

import type { Locale } from '@/i18n/routing'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { LuCheck, LuPencil, LuUndo2 } from 'react-icons/lu'
import type { InstructionDraft, InstructionDraftRow, InstructionDraftRowId } from '../_lib/instruction-draft'
import { type Audience, type Decision, type Decisions, readerLines, suggestion } from '../_lib/instruction-edits'
import { InstructionHistory, useInstructionHistory } from './instruction-history'
import { InstructionSharing } from './instruction-sharing'
import './instruction-editor.css'

interface Props {
  embedded?: boolean
  owner?: string | null
  lang: Locale
  source: 'session' | 'cumulative'
  draft: InstructionDraft
}

export function InstructionEditor({ owner, ...props }: Props) {
  return <Editor key={JSON.stringify([owner, props.lang, props.source])} owner={owner} {...props} />
}

function Editor({ draft, lang, source, owner, embedded }: Props) {
  const ru = lang === 'ru'
  const [mode, open] = useState<'short' | 'write' | 'read'>('short')
  const [audience, setAudience] = useState<Audience>('close')
  const history = useInstructionHistory({ locale: lang, source, audience }, owner, draft.signature, mode !== 'short')
  const [editing, setEditing] = useState<InstructionDraftRowId>()
  const heading = useRef<HTMLHeadingElement>(null)
  const choices: Decisions = history.choices
  const lines = readerLines(draft, choices)
  function change(row: InstructionDraftRow, decision?: Decision) {
    const next = { ...choices }
    if (decision) { next[row.id] = decision }
    else { delete next[row.id] }
    history.choose(next)
    setEditing(undefined)
  }
  const previous = useRef(mode)
  useLayoutEffect(() => {
    if (previous.current !== mode) { heading.current?.focus() }
    previous.current = mode
  }, [mode])
  const preview = mode === 'read'
  const recipient = audience === 'close' ? ru ? 'Близкому' : 'Loved one' : ru ? 'Коллеге' : 'Colleague'
  const help = draft.rows.find(({ id }) => id === 'help')!
  const chosen = choices.help
  if (history.locked) {
    return (
      <p className="hz-note">
        {ru ? 'Аккаунт изменился. Обновите страницу.' : 'Your account changed. Reload this page.'}
      </p>
    )
  }
  return (
    <section
      id={embedded ? 'legacy-instruction' : 'my-instruction'}
      tabIndex={-1}
      className="instruction"
      data-print-hide=""
      data-horizon="auto"
      aria-labelledby="instruction-title"
    >
      <p className="hz-kicker">
        {ru ? 'Инструкция ко мне' : 'A guide to me'} · {preview
          ? recipient
          : source === 'session'
          ? ru ? 'Эта порция' : 'This session'
          : ru
          ? 'Весь профиль'
          : 'Full profile'}
      </p>
      <h2 ref={heading} tabIndex={-1} id="instruction-title" className="hz-chapter">
        {ru ? 'Если я замолчал' : 'When I go quiet'}
      </h2>
      {mode === 'short'
        ? (
          <>
            <p className="hz-quote">
              {chosen?.status === 'dismissed'
                ? lines[0] ?? (ru ? 'Выберите подходящие слова.' : 'Choose your words.')
                : chosen?.text ?? suggestion(help, audience)}
            </p>
            <div className="hz-row">
              <button type="button" className="hz-button" onClick={() => open('write')}>
                {ru ? 'Составить инструкцию' : 'Write my guide'}
              </button>
              <span className="hz-note">
                {ru ? 'Личный черновик · виден только вам' : 'Private draft · only you can see it'}
              </span>
            </div>
          </>
        )
        : preview
        ? (
          <>
            <div className="instruction-lines" data-instruction-reader="">
              {lines.map((line, i) => <p className="hz-copy" key={i}>{line}</p>)}
            </div>
            <p className="hz-note">
              {ru
                ? 'Предпросмотр выбранных строк. Сам просмотр ничего не отправляет.'
                : 'Preview of your selected lines. Previewing does not send anything.'}
            </p>
            {owner && <InstructionSharing history={history} owner={owner} preview />}
            <div>
              <button type="button" className="hz-button" onClick={() => open('write')}>
                {ru ? 'К правкам' : 'Back to editing'}
              </button>
            </div>
          </>
        )
        : (
          <>
            <div className="hz-row" role="group" aria-label={ru ? 'Для кого текст' : 'Audience'}>
              {(['close', 'work'] as const).map((value) => (
                <button
                  type="button"
                  key={value}
                  className="hz-chip"
                  disabled={!!editing || history.loading}
                  aria-pressed={audience === value}
                  onClick={() => setAudience(value)}
                >
                  {value === 'close' ? ru ? 'Близкому' : 'Loved one' : ru ? 'Коллеге' : 'Colleague'}
                </button>
              ))}
            </div>
            <p className="hz-copy">
              {ru
                ? 'Выберите или перепишите нужные строки. Для каждого адресата свой текст.'
                : 'Choose or edit lines. Each audience has its own text.'} {owner
                ? ru ? 'Сохраните версию, чтобы вернуться к ней позже.' : 'Save a version to come back later.'
                : ru
                ? 'При уходе со страницы или перезагрузке правки исчезнут.'
                : 'Edits disappear when you leave or reload this page.'}
            </p>
            {owner && <InstructionHistory key={audience} history={history} busy={!!editing} />}
            {owner && !editing && <InstructionSharing history={history} owner={owner} preview={false} />}
            <div className="instruction-grid">
              {draft.rows.map((row) => (
                <Line
                  key={audience + row.id}
                  ru={ru}
                  row={row}
                  text={suggestion(row, audience)}
                  decision={choices[row.id]}
                  editing={editing === row.id}
                  busy={!!editing || !history.ready || history.loading}
                  edit={(value) => setEditing(value ? row.id : undefined)}
                  change={(decision) => change(row, decision)}
                />
              ))}
            </div>
            <div className="hz-row">
              <button
                type="button"
                className="hz-button"
                disabled={!lines.length || !!editing || !history.ready || history.loading}
                onClick={() => {
                  open('read')
                  void history.refreshContacts()
                }}
              >
                {ru ? 'Предпросмотр' : 'Preview'}
              </button>
              <span role="status" className="hz-note">
                {ru ? 'Выбрано ' : 'Selected '}
                {lines.length} / {draft.rows.length}
              </span>
              <button type="button" className="hz-link" disabled={!!editing} onClick={() => open('short')}>
                {ru ? 'Свернуть' : 'Collapse'}
              </button>
            </div>
          </>
        )}
    </section>
  )
}

interface LineProps {
  ru: boolean
  row: InstructionDraftRow
  text: string
  editing: boolean
  busy: boolean
  decision?: Decision
  edit: (editing: boolean) => void
  change: (decision?: Decision) => void
}

function Line({ ru, row, text, editing, busy, decision, edit, change }: LineProps) {
  const [draft, setDraft] = useState('')
  const entry = useRef<HTMLButtonElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const restoreFocus = useRef(false)
  useLayoutEffect(() => {
    if (restoreFocus.current) {
      restoreFocus.current = false
      ;(entry.current ?? title.current)?.focus()
    }
  }, [decision, editing])
  const focusEdit = useCallback((element: HTMLTextAreaElement | null) => element?.focus(), [])
  const dismissed = decision?.status === 'dismissed'
  const current = decision && !dismissed ? decision.text : text
  function finish(next?: Decision) {
    restoreFocus.current = true
    change(next)
  }
  return (
    <section className="instruction-line" data-line={row.id} aria-labelledby={'line-' + row.id}>
      <h3 ref={title} id={'line-' + row.id} tabIndex={-1}>{row.title}</h3>
      {editing
        ? (
          <>
            <textarea
              className="hz-field"
              aria-labelledby={'line-' + row.id}
              value={draft}
              rows={4}
              maxLength={600}
              autoComplete="off"
              ref={focusEdit}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') { finish(decision) }
              }}
            />
            <div className="hz-row">
              <button
                type="button"
                className="hz-button"
                disabled={!draft.trim()}
                onClick={() =>
                  finish({
                    status: 'edited',
                    text: draft.trim(),
                    ...(decision?.status !== 'dismissed' && decision?.included === false && { included: false }),
                  })}
              >
                {ru ? 'Готово' : 'Done'}
              </button>
              <button type="button" className="hz-link" onClick={() => finish(decision)}>
                {ru ? 'Отмена' : 'Cancel'}
              </button>
            </div>
          </>
        )
        : (
          <>
            <p className={dismissed ? 'hz-note' : 'hz-copy'}>{dismissed ? ru ? 'Отклонено' : 'Dismissed' : current}</p>
            <div className="hz-row">
              {!dismissed && (
                <>
                  <button
                    type="button"
                    className="hz-chip"
                    disabled={busy}
                    aria-pressed={!!decision && decision.included !== false}
                    onClick={() =>
                      finish(
                        decision
                          ? { ...decision, included: decision.included === false }
                          : { status: 'confirmed', text: current },
                      )}
                  >
                    {decision && decision.included !== false && <LuCheck aria-hidden />}
                    {decision && decision.included !== false
                      ? ru ? 'Выбрано' : 'Selected'
                      : ru
                      ? 'Подходит'
                      : 'Include'}
                  </button>
                  <button
                    type="button"
                    className="hz-chip"
                    ref={entry}
                    disabled={busy}
                    onClick={() => {
                      setDraft(current)
                      edit(true)
                    }}
                  >
                    <LuPencil aria-hidden />
                    {ru ? 'Изменить' : 'Edit'}
                  </button>
                </>
              )}
              <button
                type="button"
                className="hz-link"
                disabled={busy}
                onClick={() => finish(decision ? undefined : { status: 'dismissed' })}
              >
                {decision && <LuUndo2 aria-hidden />}
                {decision ? ru ? 'Вернуть исходное' : 'Reset' : ru ? 'Не про меня' : 'Not like me'}
              </button>
            </div>
          </>
        )}
      {!dismissed && (
        <details>
          <summary>{ru ? 'Почему эта фраза' : 'Why this suggestion'}</summary>
          <p className="hz-note">{row.basis}</p>
          <p className="hz-copy">{row.alternative}</p>
          <button
            type="button"
            disabled={busy && !editing}
            className="hz-link"
            onClick={() => {
              setDraft(row.alternative)
              edit(true)
            }}
          >
            {ru ? 'Взять другой вариант' : 'Use this alternative'}
          </button>
        </details>
      )}
    </section>
  )
}
