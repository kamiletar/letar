'use client'
import { Box, Text } from '@chakra-ui/react'
import { Practice } from './practice'
import type { Interaction } from './room.action'
import { topic } from './topics'
import { Choice, useCopy } from './ui'

// Только фактически сохранённые значения. Прежние ответы не используются для подбора рекомендаций.
export function PreviousExchange(props: Interaction) {
  const { room, move, busy } = props
  const { mine, other, friend, plan, kind, ready } = room.report
  const { lang, tr } = useCopy()
  if (!mine || (!mine.contact && !mine.answers.some((a) => a !== null) && !plan)) { return null }
  const contacts = {
    message: tr('Проще ответить сообщением', 'Easier to reply by text'),
    initiate: tr('Могу написать первым', 'I can text first'),
    schedule: tr('Согласовать время', 'Set a time'),
    space: tr('Мне нужна тишина', 'I need space'),
  }
  return (
    <details className="contact-history">
      <summary>{tr('Прежние договорённости и ответы', 'Previous agreements and answers')}</summary>
      <Box mt="3">
        {mine.contact && <Text>{tr('Вы', 'You')} · {contacts[mine.contact]}</Text>}
        {other?.contact && <Text>{tr('Собеседник', 'Other person')} · {contacts[other.contact]}</Text>}
        {mine.answers.map((answer, i) => {
          if (answer === null) { return null }
          const item = topic(i, lang, kind)
          const second = other?.answers[i]
          const guess = mine.guesses?.[i]
          const theirs = other?.guesses?.[i]
          return (
            <Box key={i} my="3">
              <Text fontWeight="semibold">{item.title}</Text>
              <Text>{tr('Вы', 'You')} · {item.answers[answer]}</Text>
              {typeof second === 'number' && <Text>{tr('Собеседник', 'Other person')} · {item.answers[second]}</Text>}
              {typeof guess === 'number' && <Text>{tr('Ваша догадка', 'Your guess')} · {item.answers[guess]}</Text>}
              {typeof theirs === 'number' && (
                <Text>{tr('Догадка собеседника', 'Their guess')} · {item.answers[theirs]}</Text>
              )}
              {friend === 'live' && (
                <Choice
                  disabled={busy}
                  onClick={() => move({ type: 'answer', index: i, value: null })}
                >
                  {tr('Удалить ответ', 'Remove answer')}
                </Choice>
              )}
            </Box>
          )
        })}
        {plan && other && <Practice {...props} index={plan.index} />}
        {friend === 'live' && mine.contact && (
          <Choice
            disabled={busy}
            onClick={() => move({ type: 'contact', value: null })}
          >
            {tr('Удалить предпочтение', 'Remove preference')}
          </Choice>
        )}
        {friend !== 'live' && ready && (
          <Choice disabled={busy} onClick={() => move({ type: 'withdraw' })}>
            {tr('Отозвать ответы', 'Withdraw my answers')}
          </Choice>
        )}
      </Box>
    </details>
  )
}
