'use client'

import { useState } from 'react'
import type { HistoryState } from './instruction-history'
import { InstructionPrint } from './instruction-print'

/** Список доступов остаётся у автора. Адресат выбирается заново только в предпросмотре. */
export function InstructionSharing(
  { history: h, owner, preview }: { history: HistoryState; owner: string; preview: boolean },
) {
  const [id, select] = useState('')
  const { ru, current, contacts } = h
  const granted = contacts.filter((contact) => contact.outgoing)
  const contact = contacts.find((item) => item.roomId === id && !item.legacy)
  const available = contacts.filter((item) => !item.legacy)
  const publish = !!current && !h.changed && !h.outdated && !h.conflict
  const shared = contact?.outgoing && contact.outgoing.revisionId === current?.id
  if (!h.ready) { return null }
  return (
    <div className="instruction-sharing">
      {preview && (
        <>
          <p className="hz-note">
            {ru
              ? 'Открывается только текст выше. Отзыв закроет его в Архетесте. У получателя могут остаться копии.'
              : 'Only the text above will be shared. Revoking access hides it in Archetest. Recipients may keep copies.'}
          </p>
          {!publish
            ? (
              <button className="hz-button" type="button" disabled={h.loading || h.conflict} onClick={h.save}>
                {ru ? 'Сохранить версию' : 'Save version'}
              </button>
            )
            : available.length > 0
            ? (
              <>
                <label>
                  {ru ? 'Кому открыть' : 'Share with'}
                  <select
                    className="hz-field"
                    value={id}
                    disabled={h.loading}
                    onChange={(event) => select(event.target.value)}
                  >
                    <option value="">{ru ? 'Выберите контакт' : 'Choose a contact'}</option>
                    {available.map(({ roomId, name, code }) => (
                      <option key={roomId} value={roomId}>{name || (ru ? 'Контакт' : 'Contact')} · {code}</option>
                    ))}
                  </select>
                </label>
                {contact && (
                  <button
                    type="button"
                    className="hz-button"
                    disabled={h.loading || !!shared}
                    onClick={() =>
                      h.run({
                        op: 'publish',
                        viewer: owner,
                        roomId: contact.roomId,
                        version: contact.version,
                        revisionId: current.id,
                        expectedId: contact.outgoing?.id ?? null,
                      })}
                  >
                    {shared ? ru ? 'Уже доступно' : 'Already shared' : contact.outgoing
                      ? ru ? 'Заменить открытый текст' : 'Replace shared text'
                      : ru
                      ? 'Открыть выбранный текст'
                      : 'Share selected text'} · {contact.name || contact.code}
                  </button>
                )}
              </>
            )
            : (
              <p className="hz-note">
                {ru ? 'Пока нет контактов с обменом профилями.' : 'No contacts with active profile sharing yet.'}
              </p>
            )}
          <p role="status" className={h.error ? 'hz-error' : 'hz-note'}>{h.message}</p>
        </>
      )}
      {!preview && granted.length > 0 && (
        <details className="instruction-grants">
          <summary>{ru ? 'Кому открыт текст' : 'Who has access'} · {granted.length}</summary>
          {granted.map(({ roomId, name, outgoing, legacy, code }) =>
            outgoing && (
              <div key={roomId} role="group" aria-label={name || code}>
                <strong>{name} · {code}{legacy ? ru ? ' · прежний обмен' : ' · previous exchange' : ''}</strong>
                {outgoing.lines.map((line, i) => <p className="hz-copy" key={i}>{line}</p>)}
                {!h.loading && (
                  <InstructionPrint
                    key={outgoing.id}
                    owner={owner}
                    roomId={roomId}
                    publicationId={outgoing.id}
                    ru={ru}
                  />
                )}
                <button
                  type="button"
                  disabled={h.loading}
                  className="hz-link"
                  onClick={() => h.run({ op: 'revoke', viewer: owner, roomId, expectedId: outgoing.id })}
                >
                  {ru ? 'Отозвать доступ' : 'Revoke access'} · {name}
                </button>
              </div>
            )
          )}
        </details>
      )}
    </div>
  )
}
