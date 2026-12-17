'use client'

import { Box, Text, Wrap } from '@chakra-ui/react'
import { Charts } from './charts'
import type { Interaction } from './interview'
import { ProfileScenarios } from './profile-scenarios'
import { Choice, Title, useCopy } from './ui'

export function WorkProfiles({ room, busy, move, openFriend }: Interaction & { openFriend: () => void }) {
  const { tr } = useCopy()
  const state = room.report.workProfiles
  const mine = room.host ? 'a' : 'b'
  const waiting = state === mine
  const incoming = !!state && state !== 'live' && !waiting
  const name = room.name || tr('Коллега', 'Your colleague')
  const scores = room.workScores
  return (
    <>
      <Box bg="bg.subtle" borderRadius="xl" p={{ base: 4, md: 5 }}>
        <Title>{tr('Радары и триады', 'Radar and triads')}</Title>
        {scores
          ? (
            <>
              <Text my="2">
                {tr(
                  'Сопоставьте тестовые шкалы и обсудите, что из этого заметно в работе.',
                  'Compare test scores and discuss which patterns you recognise at work.',
                )}
              </Text>
              <Wrap>
                {room.friendshipId && (
                  <Choice disabled={busy} onClick={openFriend}>
                    {tr('Управлять обменом с другом', 'Manage profile sharing as friends')}
                  </Choice>
                )}
                {state === 'live' && (
                  <Choice
                    disabled={busy}
                    onClick={() => move({ type: 'workProfiles', enabled: false })}
                  >
                    {tr('Закрыть обмен в рабочем отчёте', 'Stop sharing in the work report')}
                  </Choice>
                )}
              </Wrap>
            </>
          )
          : (
            <>
              <Text my="2">
                {tr(
                  'После подтверждения обоими вы увидите имена и текущие баллы друг друга, включая состояния и триады. Любой из вас может закрыть обмен.',
                  'Once both agree, you can see each other’s names and current scores, including states and triads. Either person can stop sharing.',
                )}
              </Text>
              <Text role="status" mb="2">
                {waiting
                  ? tr('Вы подтвердили. Ждём ответа коллеги.', 'You agreed. Waiting for your colleague.')
                  : incoming
                  ? tr('Коллега уже подтвердил. Решение за вами.', 'Your colleague agreed. It’s your choice now.')
                  : null}
              </Text>
              <Wrap>
                {!waiting && (
                  <Choice
                    disabled={busy}
                    variant="solid"
                    onClick={() => move({ type: 'workProfiles', enabled: true })}
                  >
                    {incoming
                      ? tr('Подтвердить обмен профилями', 'Accept profile sharing')
                      : tr('Предложить обмен профилями', 'Request profile sharing')}
                  </Choice>
                )}
                {(waiting || incoming) && (
                  <Choice
                    disabled={busy}
                    onClick={() => move({ type: 'workProfiles', enabled: false })}
                  >
                    {waiting ? tr('Отменить запрос', 'Cancel request') : tr('Отклонить запрос', 'Decline request')}
                  </Choice>
                )}
              </Wrap>
            </>
          )}
      </Box>
      {scores && (
        <>
          {scores.mine.scores.length || scores.other.scores.length
            ? <Charts mine={scores.mine.scores} other={scores.other.scores} name={name} host={room.host} />
            : (
              <Text color="fg.muted">
                {tr(
                  'Пока не хватает ответов для графиков. Они появятся здесь после прохождения теста.',
                  'There aren’t enough answers for charts yet. They will appear here after the test.',
                )}
              </Text>
            )}
          <ProfileScenarios
            first={scores.mine.traits[0]}
            second={scores.other.traits[0]}
            name={name}
            host={room.host}
          />
        </>
      )}
    </>
  )
}
