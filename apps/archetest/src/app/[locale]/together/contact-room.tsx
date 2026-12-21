'use client'

import { LuArrowLeft } from 'react-icons/lu'
import { More } from './contacts'
import { useContexts } from './context'
import type { Move } from './model'
import { PreviousExchange } from './previous-exchange'
import type { Request, Room } from './room.action'
import { SharedReport } from './shared-report'
import { Choice, Title, useCopy } from './ui'
import { WorkProfiles } from './work-profiles'

export function ContactRoom({ room, run, busy, manage, offline }: {
  room: Room
  run: (req: Request) => Promise<boolean>
  busy: boolean
  manage: () => void
  offline: boolean
}) {
  const { tr, date } = useCopy()
  const labels = useContexts()
  const live = room.report.friend === 'live'
  const profiles = live && room.report.mine?.scores && room.report.other?.scores
    ? { mine: room.report.mine.scores, other: room.report.other.scores }
    : room.workScores && { mine: room.workScores.mine.scores, other: room.workScores.other.scores }
  const move = async (action: Move) => {
    if (offline || busy) { return false }
    return run({ op: 'write', id: room.id, host: room.host, revision: room.revision, action })
  }
  const name = room.name || tr('Контакт · ', 'Contact · ') + room.report.code
  const navigation = (
    <>
      <Choice variant="plain" disabled={busy} onClick={() => run({ op: 'list' })}>
        <LuArrowLeft aria-hidden />
        {tr('Контакты', 'Contacts')}
      </Choice>
      {(!live || room.report.temporary) && <p className="hz-note">{tr('До ', 'Until ')}{date(room.expires)}</p>}
      <More name={name} busy={busy} show={manage} />
    </>
  )
  return (
    <div className="pair-stack" hidden={offline}>
      {!offline && (profiles
        ? (
          <SharedReport
            {...profiles}
            exchange={{ viewer: room.viewerId, roomId: room.id, revision: room.revision }}
            navigation={navigation}
            name={name}
            host={room.host}
            kind={room.report.kind === 'work' ? 'work' : 'friends'}
            topicKey={'archetest:together:topic:' + (room.contactKey ?? room.viewerId + ':' + room.id)}
          />
        )
        : (
          <>
            <div className="contact-between">{navigation}</div>
            <h1 className="hz-chapter" tabIndex={-1}>{labels[room.report.kind]} · {room.report.code}</h1>
            {room.report.kind !== 'work' && (
              <div className="hz-panel pair-stack">
                <Title>{tr('Сравнить текущие профили', 'Compare current profiles')}</Title>
                <p>
                  {tr(
                    'Вы оба увидите имена и актуальные баллы, включая состояния и триады. Ответы теста останутся личными. Обмен действует до удаления контакта одним из вас.',
                    'You’ll both see each other’s names and current scores, including states and triads. Test answers stay private. Sharing continues until either of you removes the contact.',
                  )}
                </p>
                {room.report.friend === (room.host ? 'a' : 'b')
                  ? <p>{tr('Запрос отправлен', 'Request sent')}</p>
                  : (
                    <Choice disabled={busy} variant="solid" onClick={() => move({ type: 'friend' })}>
                      {tr('Открыть обмен профилями', 'Share profiles')}
                    </Choice>
                  )}
              </div>
            )}
          </>
        ))}
      {room.report.kind === 'work' && !offline && (
        <WorkProfiles
          room={room}
          busy={busy}
          move={move}
          openFriend={() => {
            if (room.friendshipId) { void run({ op: 'open', id: room.friendshipId }) }
          }}
        />
      )}
      <PreviousExchange room={room} move={move} busy={busy || offline} />
    </div>
  )
}
