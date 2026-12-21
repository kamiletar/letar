'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Audience, Decisions } from '../_lib/instruction-edits'
import type {
  InstructionContact,
  InstructionRequest,
  InstructionResponse,
  InstructionScope,
  InstructionVersion,
} from '../_lib/instruction-store'

interface VersionState {
  versions: InstructionVersion[]
  contacts: InstructionContact[]
  choices: Decisions
  ready: boolean
  changed: boolean
  restoredSignature?: string
  conflict?: boolean
  message?: string
  error?: boolean
}

function initial(ready: boolean): VersionState {
  return { ready, versions: [], contacts: [], choices: {}, changed: false }
}

export async function instructionRequest(request: InstructionRequest): Promise<InstructionResponse> {
  try {
    const { instructionAction } = await import('../_actions/instruction.action')
    return await instructionAction(request)
  } catch {
    return { status: 'unavailable', success: false, error: 'unavailable' }
  }
}

export function useInstructionHistory(
  scope: InstructionScope,
  owner: string | null | undefined,
  signature: string,
  visible: boolean,
) {
  const { audience, locale, source } = scope
  const account = owner || ''
  const ru = locale === 'ru'
  const [all, set] = useState<Record<Audience, VersionState>>(() => ({
    close: initial(!account),
    work: initial(!account),
  }))
  const [loading, wait] = useState(false)
  const [locked, lock] = useState(false)
  const [attempt, retry] = useState(0)
  const state = all[audience]
  const current = state.versions[0]
  const requestInFlight = useRef(false)

  const update = useCallback((values: Partial<VersionState>) => {
    set((prev) => ({ ...prev, [audience]: { ...prev[audience], ...values } }))
  }, [audience])

  const failure = useCallback((status: string) => {
    if (status === 'changedAccount' || status === 'login') {
      set({ close: initial(false), work: initial(false) })
      lock(true)
      return
    }
    const conflict = status === 'conflict'
    update({
      error: true,
      conflict,
      message: conflict
        ? ru
          ? 'Данные изменились в другой вкладке. Ваш текст остался здесь. Загрузка заменит местные правки.'
          : 'Another tab changed the saved version. Your edits are here. Loading replaces them.'
        : ru
        ? 'Не удалось связаться с хранилищем. Попробуйте ещё раз.'
        : 'Could not reach your saved versions. Try again.',
    })
  }, [ru, update])

  useEffect(() => {
    if (!account || !visible || state.ready || locked) { return }
    let disposed = false
    void instructionRequest({ op: 'list', viewer: account, audience, locale, source }).then((response) => {
      if (disposed) { return }
      if (response.status === 'list') {
        const { revisions, contacts } = response
        update({ ...initial(true), versions: revisions, contacts, choices: revisions[0]?.decisions ?? {} })
      } else { failure(response.status) }
    })
    return () => {
      disposed = true
    }
  }, [account, audience, locale, source, visible, attempt, state.ready, locked, failure, update])

  function refresh() {
    update({ ready: false, error: false, message: undefined, conflict: false })
    retry((x) => x + 1)
  }

  function choose(choices: Decisions, restoredSignature = state.restoredSignature) {
    update({ choices, restoredSignature, changed: true, ...(!state.conflict && { message: undefined, error: false }) })
  }

  async function run(request: InstructionRequest) {
    if (requestInFlight.current || locked || !state.ready) { return }
    requestInFlight.current = true
    wait(true)
    const response = await instructionRequest(request)
    if (response.status === 'list') {
      // Пока автор писал, другой участник мог изменить обмен. Перечитываем права,
      // но не заменяем решения и не снимаем конфликт сохранённых редакций.
      update({ contacts: response.contacts })
    } else if (response.status === 'saved') {
      update({
        versions: [response.revision, ...state.versions],
        restoredSignature: undefined,
        changed: false,
        error: false,
        message: ru ? 'Версия сохранена. Она доступна только вам.' : 'Version saved privately.',
      })
    } else if (response.status === 'published' || response.status === 'revoked' || response.status === 'deleted') {
      if (response.status === 'deleted') { update(initial(true)) }
      set((prev) => ({ close: { ...prev.close, contacts: [] }, work: { ...prev.work, contacts: [] } }))
      const fresh = await instructionRequest({ op: 'list', viewer: account, ...scope })
      if (fresh.status === 'list') {
        set((prev) => ({
          close: { ...prev.close, contacts: fresh.contacts },
          work: { ...prev.work, contacts: fresh.contacts },
        }))
        update({
          error: false,
          message: response.status === 'deleted'
            ? ru ? 'Версии удалены' : 'Versions deleted'
            : response.status === 'published'
            ? ru ? 'Доступ открыт' : 'Access granted'
            : ru
            ? 'Доступ отозван'
            : 'Access revoked',
        })
      } else { failure(fresh.status) }
    } else {
      if (request.op === 'list') { update({ contacts: [] }) }
      failure(response.status)
    }
    requestInFlight.current = false
    wait(false)
  }

  return {
    ...state,
    loading,
    locked,
    current,
    refresh,
    choose,
    run,
    ru,
    refreshContacts: () => account && !state.conflict && run({ op: 'list', viewer: account, ...scope }),
    save: () =>
      run({
        op: 'save',
        viewer: account,
        ...scope,
        decisions: state.choices,
        signature,
        expectedId: current?.id ?? null,
      }),
    remove: () => current && run({ op: 'delete', viewer: account, ...scope, expectedId: current.id }),
    outdated: !!current && (state.restoredSignature ?? current.signature) !== signature,
  }
}

export type HistoryState = ReturnType<typeof useInstructionHistory>

export function InstructionHistory({ history: h, busy }: { history: HistoryState; busy: boolean }) {
  const [deleting, confirm] = useState(false)
  const { ru } = h
  const disabled = busy || h.loading
  return (
    <div className="instruction-storage">
      {h.outdated && (
        <p className="hz-copy">
          {ru
            ? 'Профиль изменился. Правки сохранены, а пояснения уже относятся к новым ответам. Проверьте их перед сохранением.'
            : 'Your profile changed. Your edits remain, but explanations use your latest answers. Review them before saving.'}
        </p>
      )}
      {h.ready && !h.conflict && (
        <div className="hz-row">
          <button type="button" className="hz-chip" disabled={disabled || (!h.changed && !h.outdated)} onClick={h.save}>
            {ru ? 'Сохранить версию' : 'Save version'}
          </button>
          {h.changed && <span className="hz-note">{ru ? 'Есть несохранённые правки' : 'Unsaved edits'}</span>}
        </div>
      )}
      <p role="status" className={h.error ? 'hz-error' : 'hz-note'}>
        {h.loading || (!h.ready && !h.error) ? ru ? 'Обновляем…' : 'Updating…' : h.message}
      </p>
      {(h.conflict || (!h.ready && h.error)) && (
        <button type="button" className="hz-link" disabled={disabled} onClick={h.refresh}>
          {h.conflict ? ru ? 'Загрузить последнюю' : 'Load latest' : ru ? 'Попробовать снова' : 'Try again'}
        </button>
      )}
      {h.current && (
        <details className="instruction-history">
          <summary>{ru ? 'Личные версии' : 'Private versions'} · {h.versions.length}</summary>
          {h.versions.map((version, i) => (
            <div className="hz-row" key={version.id}>
              <span className="hz-note">
                {new Date(version.createdAt).toLocaleString(ru ? 'ru-RU' : 'en-GB')} · {ru ? 'Версия' : 'Version'}{' '}
                {h.versions.length - i}
              </span>
              {(i > 0 || h.changed) && (
                <button
                  type="button"
                  className="hz-link"
                  disabled={disabled || h.conflict}
                  onClick={() => h.choose(version.decisions, version.signature)}
                >
                  {ru ? 'Восстановить' : 'Restore'}
                </button>
              )}
            </div>
          ))}
          {deleting
            ? (
              <div>
                <p className="hz-copy">
                  {ru
                    ? 'Удалить все версии для этой аудитории и языка в этом отчёте? Доступ к этим текстам закроется.'
                    : 'Delete all versions for this audience, language and report? Access to these texts will end.'}
                </p>
                <div className="hz-row">
                  <button
                    type="button"
                    className="hz-chip"
                    disabled={disabled}
                    onClick={() => {
                      confirm(false)
                      void h.remove()
                    }}
                  >
                    {ru ? 'Да, удалить' : 'Delete all'}
                  </button>
                  <button type="button" className="hz-link" disabled={disabled} onClick={() => confirm(false)}>
                    {ru ? 'Отмена' : 'Cancel'}
                  </button>
                </div>
              </div>
            )
            : (
              <button type="button" className="hz-link" disabled={disabled} onClick={() => confirm(true)}>
                {ru ? 'Удалить версии' : 'Delete versions'}
              </button>
            )}
        </details>
      )}
    </div>
  )
}
