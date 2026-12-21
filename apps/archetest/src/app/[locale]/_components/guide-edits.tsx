'use client'

import type { Locale } from '@/i18n/routing'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { GuideChapter } from '../_lib/guide-book'
import {
  allowedGuideTopic,
  GUIDE_TEXT_LIMIT,
  type GuideAudience,
  type GuideChanges,
  guideSnapshot,
  type GuideSnapshotChapter,
  type GuideVersion,
  readGuestGuide,
} from '../_lib/guide-edits'
import { clearGuestGuide, guestGuideKey } from '../_lib/guide-edits-guest'
import type { GuideAuthorWords } from '../_lib/guide-profile'
import type {
  InstructionContact,
  InstructionRequest,
  InstructionResponse,
  InstructionScope,
} from '../_lib/instruction-store'
import { instructionRequest } from './instruction-history'
import { InstructionPrint } from './instruction-print'

interface Options {
  owner?: string | null
  lang: Locale
  source: InstructionScope['source']
  audience: GuideAudience
}

interface EditorState {
  changes: GuideChanges
  versions: GuideVersion[]
  contacts: InstructionContact[]
  ready: boolean
  error: string
}

function empty(ready: boolean): EditorState {
  return { changes: { text: {}, hidden: [] }, versions: [], contacts: [], ready, error: '' }
}

export function useGuideEdits({ owner, lang, source, audience }: Options) {
  const context = JSON.stringify([owner ?? null, owner === undefined, lang, source])
  const [workspace, setWorkspace] = useState(() => ({
    context,
    locked: false,
    editors: {} as Partial<Record<GuideAudience, EditorState>>,
  }))
  // React повторит рендер до отображения детей. Даже на кадр чужой ввод не попадёт на экран.
  if (workspace.context !== context) { setWorkspace({ context, locked: false, editors: {} }) }
  const state = workspace.context === context ? workspace.editors[audience] ?? empty(false) : empty(false)
  const locked = workspace.context === context && workspace.locked
  const ru = lang === 'ru'
  const [attempt, reload] = useState(0)
  const [busy, setBusy] = useState<symbol | null>(null)
  const token = useMemo(() => Symbol(JSON.stringify([context, audience])), [context, audience])
  const activeScope = useRef<symbol | null>(null)
  const inFlight = useRef<symbol | null>(null)
  useLayoutEffect(() => {
    activeScope.current = token
    return () => {
      activeScope.current = null
    }
  }, [token])

  const update = useCallback((fn: (previous: EditorState) => EditorState) => {
    if (activeScope.current !== token) { return }
    setWorkspace((prev) =>
      prev.context === context && !prev.locked
        ? { ...prev, editors: { ...prev.editors, [audience]: fn(prev.editors[audience] ?? empty(false)) } }
        : prev
    )
  }, [audience, context, token])
  const failed = useCallback((status: string) => {
    if (activeScope.current !== token) { return }
    if (status === 'changedAccount' || status === 'login') {
      setWorkspace({ context, locked: true, editors: {} })
    } else {
      update((prev) => ({ ...prev, error: status }))
    }
  }, [token, context, update])
  useLayoutEffect(() => {
    if (owner) { clearGuestGuide() }
    if (owner === null && !state.ready) {
      const changes = readGuestGuide({ locale: lang, source, audience })
      queueMicrotask(() => update(() => ({ ...empty(true), changes })))
    }
  }, [owner, state.ready, lang, source, audience, update])
  useLayoutEffect(() => {
    if (owner !== null || !state.ready) { return }
    try {
      sessionStorage.setItem(guestGuideKey({ locale: lang, source, audience }), JSON.stringify(state.changes))
    } catch { /* В этой сессии правки остаются в памяти. */ }
  }, [owner, state.ready, lang, source, audience, state.changes])
  const needsLoad = !state.ready && !state.error
  useEffect(() => {
    if (!owner || !needsLoad || locked) { return }
    let active = true
    void instructionRequest({ op: 'guideList', viewer: owner, locale: lang, source, audience }).then((response) => {
      if (!active || activeScope.current !== token) { return }
      if (response.status === 'guideList') {
        update(() => ({
          ...empty(true),
          versions: response.versions,
          contacts: response.contacts,
          changes: response.versions[0]?.changes ?? empty(true).changes,
        }))
      } else { failed(response.status) }
    })
    return () => {
      active = false
    }
  }, [owner, audience, lang, source, update, failed, token, needsLoad, locked, attempt])

  const scope = { viewer: owner ?? '', locale: lang, source, audience }
  const current = state.versions[0]
  const editable = state.ready && !locked && busy !== token
  function change(fn: (prev: GuideChanges) => GuideChanges) {
    if (!editable || activeScope.current !== token || inFlight.current === token) { return }
    update((prev) => ({ ...prev, changes: fn(prev.changes) }))
  }
  async function run(request: InstructionRequest) {
    if (
      !owner || !editable || activeScope.current !== token || inFlight.current === token || state.error === 'conflict'
    ) { return }
    inFlight.current = token
    setBusy(token)
    try {
      const response = await instructionRequest(request)
      if (activeScope.current !== token) { return }
      if (response.status === 'guideSaved') {
        update((prev) => ({ ...prev, versions: [response.version, ...prev.versions], error: '' }))
      } else if (response.status === 'guideList') {
        update((prev) => ({
          ...prev,
          contacts: response.contacts,
          error: prev.versions[0]?.id === response.versions[0]?.id ? '' : 'conflict',
        }))
      } else if (response.status === 'published' || response.status === 'revoked') {
        const fresh: InstructionResponse = await instructionRequest({ ...scope, op: 'guideList' })
        if (activeScope.current !== token) { return }
        if (fresh.status === 'guideList') {
          update((prev) => ({ ...prev, contacts: fresh.contacts, error: '' }))
        } else { failed(fresh.status) }
      } else { failed(response.status) }
    } finally {
      if (inFlight.current === token) { inFlight.current = null }
      if (activeScope.current === token) { setBusy(null) }
    }
  }
  const authorWords = useMemo<GuideAuthorWords[]>(() =>
    Object.entries(state.changes.text)
      .map(([topic, text]) => ({ topic, text, revision: 1, audience })), [state.changes.text, audience])
  return {
    authorWords,
    hidden: state.changes.hidden,
    ready: state.ready && !locked,
    locked,
    loading: busy === token,
    state,
    current,
    owner,
    audience,
    source,
    ru,
    setText(topic: string, text: string) {
      if (!allowedGuideTopic(topic, audience) || text.length > GUIDE_TEXT_LIMIT) { return }
      change((prev) => {
        const next = { ...prev.text }
        if (text.trim()) { next[topic] = text }
        else { delete next[topic] }
        return { ...prev, text: next }
      })
    },
    hide(topic: string) {
      if (allowedGuideTopic(topic, audience)) {
        change((prev) => ({ ...prev, hidden: [...new Set([...prev.hidden, topic])] }))
      }
    },
    restore(topic: string) {
      change((prev) => ({ ...prev, hidden: prev.hidden.filter((id) => id !== topic) }))
    },
    restoreVersion(version: GuideVersion) {
      change(() => version.changes)
    },
    retry() {
      if (state.ready && state.error !== 'conflict') {
        void run({ ...scope, op: 'guideList' })
      } else {
        update(() => empty(false))
        reload((n) => n + 1)
      }
    },
    save(snapshot: GuideSnapshotChapter[]) {
      return run({
        ...scope,
        op: 'guideSave',
        expectedId: current?.id ?? null,
        data: { changes: state.changes, snapshot },
      })
    },
    async publish(contact: InstructionContact) {
      if (current && audience !== 'self' && !contact.legacy) {
        await run({
          op: 'publish',
          viewer: scope.viewer,
          roomId: contact.roomId,
          revisionId: current.id,
          version: contact.version,
          expectedId: contact.outgoing?.id ?? null,
        })
      }
    },
    async revoke(contact: InstructionContact) {
      if (contact.outgoing) {
        await run({ op: 'revoke', viewer: scope.viewer, roomId: contact.roomId, expectedId: contact.outgoing.id })
      }
    },
  }
}

type Edits = ReturnType<typeof useGuideEdits>

export function GuideRevisionControls({ edits, chapters }: { edits: Edits; chapters: readonly GuideChapter[] }) {
  const snapshot = guideSnapshot(chapters, edits.audience, edits.hidden)
  // Смена текста, получателя редакции или аккаунта снимает прежний предпросмотр.
  return (
    <RevisionControls
      key={JSON.stringify([edits.owner, edits.source, edits.audience, edits.ru, snapshot])}
      edits={edits}
      snapshot={snapshot}
    />
  )
}

function RevisionControls({ edits: h, snapshot }: { edits: Edits; snapshot: GuideSnapshotChapter[] }) {
  const [contactId, select] = useState('')
  const [preview, show] = useState(false)
  const { ru, state, current, owner } = h
  if (h.locked || !owner) { return null }
  const busy = h.loading || !h.ready
  const changed = !current || JSON.stringify(current.changes) !== JSON.stringify(state.changes)
    || JSON.stringify(current.snapshot) !== JSON.stringify(snapshot)
  const contact = state.contacts.find((item) => item.roomId === contactId && !item.legacy)
  const available = state.contacts.filter((c) => !c.legacy)
  const lines = snapshot.flatMap((chapter) => chapter.lines)
  const conflict = state.error === 'conflict'
  return (
    <section className="instruction-storage" aria-label={ru ? 'Версии и доступ' : 'Versions and access'}>
      {state.error && (
        <p role="alert" className="hz-error">
          {conflict
            ? ru
              ? 'В другой вкладке уже есть новая версия. Загрузка заменит текущие правки.'
              : 'Another tab saved a new version. Loading it will replace your current edits.'
            : ru
            ? 'Не удалось обновить версии.'
            : 'Could not update versions.'}{' '}
          <button type="button" className="hz-link" onClick={h.retry}>
            {ru ? 'Загрузить последнюю' : 'Load latest'}
          </button>
        </p>
      )}
      <button
        type="button"
        className="hz-chip"
        disabled={busy || conflict || !changed}
        onClick={() => void h.save(snapshot)}
      >
        {ru ? 'Сохранить личную версию' : 'Save private version'}
      </button>
      {!!state.versions.length && (
        <details>
          <summary>{ru ? 'Личные версии' : 'Private versions'} · {state.versions.length}</summary>
          {state.versions.map((version) => (
            <details key={version.id}>
              <summary>{new Date(version.createdAt).toLocaleString(ru ? 'ru-RU' : 'en-GB')}</summary>
              {version.snapshot.flatMap((ch) => ch.lines).map((line, i) => <p className="hz-copy" key={i}>{line}</p>)}
              <button type="button" className="hz-link" disabled={busy} onClick={() => h.restoreVersion(version)}>
                {ru ? 'Вернуть правки этой версии' : 'Restore edits from this version'}
              </button>
            </details>
          ))}
        </details>
      )}
      {h.audience !== 'self' && !!lines.length && !!available.length && (
        <>
          <label>
            {ru ? 'Контакт' : 'Contact'}{' '}
            <select
              className="hz-field"
              value={contactId}
              onChange={(e) => {
                select(e.target.value)
                show(false)
              }}
            >
              <option value="">{ru ? 'Выберите контакт' : 'Choose a contact'}</option>
              {available.map((item) => (
                <option key={item.roomId} value={item.roomId}>
                  {item.name || (ru ? 'Контакт' : 'Contact')} · {item.code}
                </option>
              ))}
            </select>
          </label>
          {contact && (
            <button type="button" className="hz-chip" onClick={() => show(!preview)}>
              {ru ? 'Предпросмотр для контакта' : 'Preview for contact'}
            </button>
          )}
          {preview && contact && (
            <div>
              <strong>{contact.name} · {contact.code}</strong>
              {lines.map((line, i) => <p className="hz-copy" key={i}>{line}</p>)}
              {changed && (
                <p className="hz-note">
                  {ru ? 'Сохраните эту версию перед передачей.' : 'Save this version before sharing.'}
                </p>
              )}
              <button
                type="button"
                className="hz-button"
                disabled={busy || changed || conflict || contact.outgoing?.revisionId === current?.id}
                onClick={() => void h.publish(contact)}
              >
                {ru ? 'Открыть этот текст' : 'Share this text'} · {contact.name || contact.code}
              </button>
            </div>
          )}
        </>
      )}
      {state.contacts.filter((c) => c.outgoing).map((c) => (
        <details key={c.roomId}>
          <summary>{ru ? 'Доступ открыт' : 'Shared with'} · {c.name || c.code}</summary>
          {c.outgoing!.lines.map((line, i) => <p className="hz-copy" key={i}>{line}</p>)}
          <InstructionPrint owner={owner} roomId={c.roomId} publicationId={c.outgoing!.id} ru={ru} />
          <button type="button" className="hz-link" disabled={busy} onClick={() => void h.revoke(c)}>
            {ru ? 'Отозвать доступ' : 'Revoke access'}
          </button>
        </details>
      ))}
    </section>
  )
}
