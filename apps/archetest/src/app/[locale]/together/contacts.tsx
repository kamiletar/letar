'use client'

import { useState } from 'react'
import { LuArrowRight, LuCheck, LuClock, LuEllipsis, LuPlus } from 'react-icons/lu'
import { ContactDialog, Initial } from './contact-dialog'
import { useContexts } from './context'
import { InviteDialog, type SentLink, shareInvitation } from './invitation'
import { type ContactLabel, contactLabels } from './labels'
import type { Request, Response } from './room.action'
import { TeamEntry } from './team-picker'
import { Choice, Title, useCopy } from './ui'

export type List = Extract<Response, { status: 'list' }>
export type Summary = List['rooms'][number]
type Contact = List['contacts'][number]
type Actions = { busy: boolean; run: (req: Request) => Promise<boolean> }
type Manage = { manage: (id: string) => void }

export function More({ name, busy, show }: { name: string; busy: boolean; show: () => void }) {
  const { tr } = useCopy()
  return (
    <button
      type="button"
      className="contact-icon"
      aria-haspopup="dialog"
      aria-label={tr('Действия · ', 'Actions · ') + name}
      disabled={busy}
      onClick={(e) => {
        e.currentTarget.focus()
        show()
      }}
    >
      <LuEllipsis aria-hidden strokeWidth={3} />
    </button>
  )
}

function useContact() {
  const { tr, lang } = useCopy()
  return (contact: Contact) => {
    const primary = contact.roles.find((role) => role.id === contact.primaryId)!
    const name = contact.name || tr('Контакт · ', 'Contact · ') + primary.code
    const label = !primary.profiles
      ? tr('Открыть обмен', 'Open exchange')
      : primary.friend && !primary.temporary
      ? tr('Сравнить профили', 'Compare profiles')
      : tr('Сравнение до ', 'Compare until ')
        + new Date(primary.expires).toLocaleDateString(lang, { day: 'numeric', month: 'long' })
    return { name, primary, label }
  }
}

function useLabelNames() {
  const { tr } = useCopy()
  return {
    friend: tr('Друг', 'Friend'),
    colleague: tr('Коллега', 'Colleague'),
    family: tr('Семья', 'Family'),
    partner: tr('Партнёр', 'Partner'),
    housemate: tr('Сосед', 'Housemate'),
  } satisfies Record<ContactLabel, string>
}

function Sent({ link }: { link: SentLink }) {
  const { tr } = useCopy()
  const [result, setResult] = useState(link.result)
  const messages = {
    copied: tr('Ссылка скопирована', 'Link copied'),
    shared: tr('Ссылка передана для отправки', 'Link shared'),
    cancelled: tr('Отправка отменена. Ссылка остаётся действующей.', 'Sharing cancelled. The link is still valid.'),
    failed: tr(
      'Скопировать не удалось. Попробуйте ещё раз или скопируйте ссылку ниже.',
      'Copy failed. Try again or copy the link below.',
    ),
  }
  return (
    <div className="pair-stack contact-sent">
      <p role="status" tabIndex={-1} className={result === 'failed' ? 'hz-error' : 'hz-success'}>{messages[result]}</p>
      {result === 'failed' && (
        <input
          className="hz-field"
          aria-label={tr('Ссылка на приглашение', 'Invitation link')}
          readOnly
          value={link.url}
          onFocus={(e) => e.target.select()}
        />
      )}
      <div className="hz-row">
        {typeof navigator.share === 'function' && (
          <Choice onClick={async () => setResult(await shareInvitation(link.url))}>
            {tr('Поделиться ссылкой', 'Share link')}
          </Choice>
        )}
        <Choice onClick={async () => setResult(await shareInvitation(link.url, true))}>
          {tr('Скопировать ссылку', 'Copy link')}
        </Choice>
      </div>
    </div>
  )
}

export function Contacts(
  { list, busy, run, manage, link, openTeam }:
    & { list: List; link?: SentLink; openTeam: (ids: string[]) => void }
    & Actions
    & Manage,
) {
  const { tr, date } = useCopy()
  const describe = useContact()
  const names = useLabelNames()
  const [invite, setInvite] = useState<true | string>()
  const pending = list.rooms.filter((item) => !item.paired)
  const replace = pending.find((item) => item.id === invite)
  const empty = !list.contacts.length && !pending.length
  const add = (
    <Choice
      className="hz-button contact-add"
      aria-haspopup="dialog"
      disabled={busy}
      onClick={(e) => {
        e.currentTarget.focus()
        setInvite(true)
      }}
    >
      <LuPlus aria-hidden />
      {tr('Пригласить', 'Invite')}
    </Choice>
  )
  return (
    <div className="contacts">
      <div className="contact-between">
        <h1 className="hz-chapter" tabIndex={-1}>{tr('Контакты', 'Contacts')}</h1>
        {!empty && add}
      </div>
      {empty && (
        <>
          <p className="contact-intro">
            {tr(
              'Пригласите человека, чтобы увидеть, что вас объединяет, и узнать, как вам проще договориться. Достаточно результатов основного теста.',
              'Invite someone to see what you have in common and how to reach an agreement. You only need your main test results.',
            )}
          </p>
          {add}
        </>
      )}
      {list.requests.length > 0 && (
        <section className="contact-section pair-stack">
          <Title>{tr('Уведомления', 'Notifications')}</Title>
          {list.requests.map((request) => (
            <Choice
              key={request.id}
              disabled={busy}
              onClick={() => run({ op: 'open', id: request.id })}
            >
              {tr('Коллега предложил сравнить профили', 'A colleague requested profile sharing')} · {request.code}
            </Choice>
          ))}
        </section>
      )}
      <TeamEntry list={list} busy={busy} open={openTeam} />
      {list.contacts.length > 0 && (
        <ul className="contact-list">
          {list.contacts.map((contact) => {
            const { primary, name, label } = describe(contact)
            const personal = contact.labels?.map((item) => names[item]).join(' · ')
            return (
              <li className="contact-row" key={contact.contactKey}>
                <button
                  type="button"
                  className="contact-person"
                  aria-label={name + ' ' + label}
                  aria-description={personal || undefined}
                  disabled={busy}
                  onClick={() => run({ op: 'open', id: primary.id })}
                >
                  <Initial name={name} />
                  <span>
                    <strong>{name}</strong>
                    {personal && <span className="contact-labels">{personal}</span>}
                    <span className="hz-note">{label}</span>
                  </span>
                  <LuArrowRight aria-hidden />
                </button>
                <More busy={busy} name={name} show={() => manage(primary.id)} />
              </li>
            )
          })}
        </ul>
      )}
      {pending.length > 0 && (
        <section className="contact-section pair-stack">
          <Title>{tr('Ожидает ответа', 'Awaiting a response')}</Title>
          {pending.map((item) => (
            <div className="contact-pending pair-stack" key={item.id}>
              <div className="contact-between">
                <div className="contact-row">
                  <LuClock aria-hidden />
                  <div>
                    {tr('Личная ссылка', 'Private link')}
                    {pending.length > 1 && ' · ' + item.code}
                    <p className="hz-note">{tr('Действует до ', 'Valid until ')}{date(item.expires)}</p>
                  </div>
                </div>
                <div className="hz-row">
                  <Choice
                    variant="plain"
                    disabled={busy}
                    aria-haspopup="dialog"
                    onClick={(e) => {
                      e.currentTarget.focus()
                      setInvite(item.id)
                    }}
                  >
                    {tr('Заменить ссылку', 'Replace link')}
                  </Choice>
                  <Choice
                    variant="plain"
                    disabled={busy}
                    onClick={() => run({ op: 'close', id: item.id, pending: true })}
                  >
                    {tr('Отозвать', 'Revoke')}
                  </Choice>
                </div>
              </div>
              {link?.id === item.id && <Sent key={link.url} link={link} />}
            </div>
          ))}
        </section>
      )}
      {(invite === true || replace) && (
        <InviteDialog
          busy={busy}
          close={() => setInvite(undefined)}
          replace={replace}
          send={async (limited) => {
            await run(
              replace ? { op: 'replace', id: replace.id } : { op: 'invite', access: limited ? 'temporary' : 'ongoing' },
            )
            setInvite(undefined)
          }}
        />
      )}
    </div>
  )
}

export function ManageContact({ contact, busy, run, close, current, viewer }: {
  contact: Contact
  viewer: string
  close: () => void
  current?: string
} & Actions) {
  const { tr, date } = useCopy()
  const describe = useContact()
  const labels = useContexts()
  const names = useLabelNames()
  const [draft, setDraft] = useState<ContactLabel[]>()
  const [failed, setFailed] = useState(false)
  const [confirm, setConfirm] = useState<'all' | 'one'>()
  const { primary, name } = describe(contact)
  const multiple = contact.roles.length > 1
  const access = (role: Summary) =>
    !role.profiles
      ? tr('Без обмена баллами', 'No scores shared')
      : role.friend && !role.temporary
      ? tr('Без ограничения срока', 'No time limit')
      : tr('Обмен до ', 'Sharing until ') + date(role.expires)
  const role = contact.roles.find((item) => item.id === current)
  const single = confirm === 'one' ? role : undefined
  const title = tr('Мои метки', 'My labels')
  if (draft) {
    return (
      <ContactDialog busy={busy} title={title} close={close}>
        <strong>{name}</strong>
        <p className="hz-note">
          {tr(
            'Метки видны только вам и не меняют доступ к профилям. Можно выбрать несколько.',
            'Only you can see these labels. They don’t change profile access. Choose as many as you like.',
          )}
        </p>
        <div className="hz-row" role="group" aria-label={title}>
          {contactLabels.map((label) => {
            const chosen = draft.includes(label)
            return (
              <Choice
                key={label}
                aria-pressed={chosen}
                disabled={busy}
                onClick={() => setDraft(chosen ? draft.filter((item) => item !== label) : [...draft, label])}
              >
                {chosen && <LuCheck aria-hidden />}
                {names[label]}
              </Choice>
            )
          })}
        </div>
        {failed && (
          <p className="hz-error" role="alert">
            {tr('Не удалось проверить сохранение. Повторите попытку.', 'Could not confirm your changes. Try again.')}
          </p>
        )}
        <div className="hz-row">
          <Choice
            variant="solid"
            disabled={busy}
            onClick={async () => {
              setFailed(false)
              const saved = await run({
                op: 'labels',
                id: primary.id,
                viewer,
                labels: contactLabels.filter((label) => draft.includes(label)),
              })
              if (!saved) { setFailed(true) }
            }}
          >
            {tr('Сохранить', 'Save')}
          </Choice>
          <Choice variant="plain" disabled={busy || !draft.length} onClick={() => setDraft([])}>
            {tr('Снять все', 'Clear all')}
          </Choice>
        </div>
      </ContactDialog>
    )
  }
  if (confirm === 'all' || single) {
    const all = !single
    return (
      <ContactDialog
        busy={busy}
        title={all ? tr('Удалить контакт?', 'Remove contact?') : tr('Закрыть этот обмен?', 'Close this exchange?')}
        close={close}
      >
        <p>
          <strong>{name}{single && ' · ' + single.code}</strong>
        </p>
        <p>
          {all
            ? tr(
              'Вы оба потеряете доступ к профилям друг друга, ко всем вашим сравнениям, истории и практике. Ваши собственные результаты сохранятся.',
              'Both of you will lose access to each other’s profiles, all your comparisons, their history and practice. Your own results will stay intact.',
            )
            : tr(
              'Вы оба потеряете этот отчёт, его историю и практику. Остальные обмены с этим человеком сохранятся.',
              'Both of you will lose this report, its history and practice. Your other exchanges with this person will remain active.',
            )}
        </p>
        <p className="hz-note">
          {tr('Уже сохранённые копии останутся у получателей.', 'Previously saved copies cannot be recalled.')}
        </p>
        <Choice
          className="hz-chip hz-error"
          disabled={busy}
          onClick={() => run(all ? { op: 'removeContact', id: primary.id } : { op: 'close', id: single.id })}
        >
          {tr('Удалить для обоих', 'Delete for both')}
        </Choice>
        <Choice variant="plain" disabled={busy} onClick={close}>{tr('Отмена', 'Cancel')}</Choice>
      </ContactDialog>
    )
  }
  return (
    <ContactDialog title={name} busy={busy} close={close}>
      <p className="hz-note">{access(primary)}</p>
      <button type="button" disabled={busy} className="contact-action" onClick={() => setDraft(contact.labels ?? [])}>
        {title}
      </button>
      {(multiple || !primary.profiles || !primary.friend || primary.kind !== 'friends') && (
        <div>
          <h3>{tr('Обмены и практика', 'Exchanges and practice')}</h3>
          {contact.roles.map((item) => (
            <button
              type="button"
              className="contact-action"
              key={item.id}
              disabled={busy}
              onClick={() => {
                close()
                if (item.id === current) {
                  const details = document.querySelector<HTMLDetailsElement>('.contact-history')
                  if (details) {
                    details.open = true
                    requestAnimationFrame(() => details.querySelector('summary')?.focus())
                  } else { requestAnimationFrame(() => document.querySelector<HTMLElement>('.together h1')?.focus()) }
                } else { void run({ op: 'open', id: item.id }) }
              }}
            >
              {item.temporary
                ? tr('Временный обмен', 'Temporary sharing')
                : item.friend && item.kind === 'friends'
                ? tr('Сравнение', 'Comparison')
                : labels[item.kind]} · {item.code}
              <span className="hz-note">
                {access(item)}
                {!item.profiles && tr(' · до ', ' · until ') + date(item.expires)}
              </span>
            </button>
          ))}
        </div>
      )}
      {multiple && role && (
        <button
          type="button"
          disabled={busy}
          className="contact-action"
          onClick={() => setConfirm('one')}
        >
          {tr('Закрыть только обмен · ', 'Close only this exchange · ')}
          {role.code}
        </button>
      )}
      <button type="button" disabled={busy} className="contact-action hz-error" onClick={() => setConfirm('all')}>
        {tr('Удалить контакт', 'Remove contact')}
      </button>
    </ContactDialog>
  )
}
