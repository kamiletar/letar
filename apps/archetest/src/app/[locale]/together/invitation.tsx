'use client'

import { useState } from 'react'
import { LuSend } from 'react-icons/lu'
import { ContactDialog, Initial } from './contact-dialog'
import type { List, Summary } from './contacts'
import { useContexts } from './context'
import { Choice, useCopy } from './ui'

function Conditions({ limited, expires, profiles }: { limited: boolean; expires?: number; profiles: boolean }) {
  const { tr, date } = useCopy()
  return (
    <>
      {profiles
        ? (
          <p className="hz-note">
            {tr(
              'Вы оба увидите имена и актуальные баллы, включая состояния и триады. Ответы теста останутся личными.',
              'You’ll both see each other’s names and current scores, including states and triads. Test answers stay private.',
            )}
          </p>
        )
        : (
          <p className="hz-note">
            {tr(
              'Прежнее приглашение. Доступ к профилям можно открыть после присоединения.',
              'Earlier invitation. You can enable profile sharing after joining.',
            )}
          </p>
        )}
      <p className="hz-note">
        {limited
          ? (
            <>
              {expires
                ? tr('Обмен до ', 'Sharing ends on ') + date(expires) + '. '
                : tr('Обмен на 30 дней с создания ссылки. ', 'Sharing lasts 30 days from link creation. ')}
              {tr('Любой из вас может прекратить его раньше.', 'Either of you can stop sharing earlier.')}
            </>
          )
          : tr(
            'Обмен действует, пока один из вас не удалит контакт.',
            'Sharing continues until either of you removes the contact.',
          )}
      </p>
    </>
  )
}

export function InviteDialog({ replace, close, busy, send }: {
  replace?: Summary
  close: () => void
  busy: boolean
  send: (limited: boolean) => void
}) {
  const { tr } = useCopy()
  const [limited, setLimited] = useState(false)
  return (
    <ContactDialog
      title={replace ? tr('Заменить ссылку', 'Replace link') : tr('Пригласить', 'Invite')}
      close={close}
      busy={busy}
    >
      {replace && (
        <p>
          {tr(
            'Старая ссылка перестанет работать. Срок останется прежним.',
            'The old link will stop working. The expiry date stays the same.',
          )}
        </p>
      )}
      <p>
        {tr(
          'Отправьте ссылку лично. Доступ получит первый, кто её примет.',
          'Send the link privately. The first person to accept it gets access.',
        )}
      </p>
      <Conditions
        limited={replace ? !replace.inviteFriend || Boolean(replace.temporary) : limited}
        profiles={!replace || Boolean(replace.inviteFriend || replace.inviteWorkProfiles)}
        expires={replace?.expires}
      />
      <Choice variant="solid" disabled={busy} onClick={() => send(limited)}>
        <LuSend aria-hidden />
        {tr('Поделиться ссылкой', 'Share link')}
      </Choice>
      {!replace && (
        <Choice variant="plain" disabled={busy} onClick={() => setLimited(!limited)}>
          {limited
            ? tr('Без ограничения срока', 'No time limit')
            : tr('Ограничить обмен 30 днями', 'Limit sharing to 30 days')}
        </Choice>
      )}
    </ContactDialog>
  )
}

export function Invitation({ invitation, busy, accept, decline }: {
  invitation: List['invitation']
  busy: boolean
  accept: () => void
  decline: () => void
}) {
  const { tr, date } = useCopy()
  const contexts = useContexts()
  if (!invitation) {
    return (
      <div className="pair-stack contact-card">
        <h1 className="hz-chapter">{tr('Приглашение недоступно', 'Invitation unavailable')}</h1>
        <p className="hz-error" role="alert">
          {tr(
            'Срок истёк, ссылка отозвана или уже использована. Попросите новое приглашение.',
            'This link has expired, was revoked or has already been used. Ask for a new invitation.',
          )}
        </p>
        <Choice onClick={decline}>{tr('К контактам', 'Back to contacts')}</Choice>
      </div>
    )
  }
  const { friend, workProfiles, name, temporary, expires, kind } = invitation
  const profiles = Boolean(friend || workProfiles)
  return (
    <div className="pair-stack contact-card">
      {name && <Initial name={name} />}
      <p className="hz-kicker">{tr('Приглашение', 'Invitation')}{!friend && ' · ' + contexts[kind]}</p>
      <h1 className="hz-chapter">
        {profiles
          ? name
            ? name + tr(' предлагает сравнить профили', ' invites you to compare profiles')
            : tr('Вас пригласили сравнить профили', 'You’re invited to compare profiles')
          : tr('Вас пригласили к обмену', 'You’re invited to share')}
      </h1>
      <Conditions profiles={profiles} limited={!friend || Boolean(temporary)} expires={expires} />
      {friend && !temporary && (
        <p className="hz-note">{tr('Принять ссылку можно до ', 'Accept this link by ')}{date(expires)}.</p>
      )}
      {friend && (
        <p className="hz-note">
          {tr(
            'Если вы уже сравниваете профили, откроется прежний отчёт с тем же сроком доступа.',
            'If you already compare profiles, your existing report will open with the same access period.',
          )}
        </p>
      )}
      <div className="pair-stack contact-accept">
        <Choice variant="solid" disabled={busy} onClick={accept}>
          {profiles
            ? tr('Добавить и сравнить', 'Add and compare')
            : tr('Принять приглашение', 'Accept invitation')}
        </Choice>
        <Choice disabled={busy} onClick={decline}>{tr('Отклонить', 'Decline')}</Choice>
      </div>
    </div>
  )
}

export async function shareInvitation(url: string, copy = false) {
  if (!copy && navigator.share) {
    try {
      await navigator.share({ url })
      return 'shared'
    } catch (error) {
      // При отмене системной отправки не копируем приватную ссылку без запроса.
      if (error instanceof Error && error.name === 'AbortError') { return 'cancelled' }
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
export type SentLink = { id: string; url: string; result: Awaited<ReturnType<typeof shareInvitation>> }
