'use client'
import { Link } from '@/i18n/navigation'
import { Box, Grid, Text, VStack, Wrap } from '@chakra-ui/react'
import { useState } from 'react'
import { getScaleName } from '../_data/personality-types'
import { VIEW_CODES } from '../_lib/perspectives'
import { formatProfilePercent } from '../_lib/profile-sections'
import { pairReading, reconnect, replyFor, stepFor } from './guidance'
import type { Interaction } from './interview'
import { type Contact, CONTACT_PLAN, type Sheet, type Trait } from './model'
import { phrase } from './situations'
import { connects, order, topic } from './topics'
import { Choice, Title, useCopy } from './ui'

export function Duo({ host, name, first, second }: { host: boolean; name: string; first: string; second: string }) {
  const { tr } = useCopy()
  return (
    <Grid gap="3" templateColumns={{ base: '1fr', md: '1fr 1fr' }}>
      {[first, second].map((step, i) => {
        const teal = host === (i === 0)
        return (
          <Box
            key={i}
            p="4"
            borderRadius="xl"
            bg={teal ? 'teal.subtle' : 'orange.subtle'}
            color={teal ? 'teal.fg' : 'orange.fg'}
          >
            <Text fontWeight="bold" mb="1">{i === 0 ? tr('Вы', 'You') : name}</Text>
            <Text lineHeight="tall">{step}</Text>
          </Box>
        )
      })}
    </Grid>
  )
}

function optionsFor(sheet: Sheet) {
  const extra = VIEW_CODES.filter((c) =>
    !sheet.traits.includes(c) && sheet.scores?.some((p) => p.code === c && p.score > 0)
  )
  return [...sheet.traits, ...extra]
}
export function Overview(
  { room, select, focus }: { focus?: number; room: Interaction['room']; select: (id: number) => void },
) {
  const { tr, lang, strength } = useCopy()
  const { mine, other, kind } = room.report
  const [a, setA] = useState<Trait>()
  const [b, setB] = useState<Trait>()
  const name = room.name || tr('Другой участник', 'Your friend')
  if (!mine || !other) { return null }
  const left = a && optionsFor(mine).includes(a) ? a : mine.traits[0]
  const right = b && optionsFor(other).includes(b) ? b : other.traits[0]
  if (!left || !right) {
    return (
      <Box>
        <Title>{tr('Пока мало данных для разбора черт', 'Too little information to compare traits')}</Title>
        <Text>
          {tr(
            'У одного из вас пока нет выраженных черт с достаточным числом ответов. Можно обсудить ситуации ниже. Профили обновятся после теста.',
            'One profile has no leading traits with enough answers yet. Try the situations below. Profiles update after the test.',
          )}
        </Text>
        {!left && (
          <Choice mt="3" asChild>
            <Link href="/test">{tr('Перейти к тесту', 'Go to test')}</Link>
          </Choice>
        )}
      </Box>
    )
  }
  const { plus, risk } = pairReading(left, right, lang)
  const contact = mine.contact && other.contact
  const tailored = contact || focus !== undefined
  const first = left === right && !room.host ? replyFor(left, lang) : stepFor(left, lang)
  const second = left === right && room.host ? replyFor(right, lang) : stepFor(right, lang)
  const leading = mine.traits.includes(left) && other.traits.includes(right)
  function source(sheet: Sheet, c: Trait) {
    const value = sheet.scores?.find((p) => p.code === c)?.score
    return c + ' · ' + getScaleName(c, { audience: 'user' }, lang === 'ru')
      + (value === undefined ? '' : ' · ' + formatProfilePercent(value, lang))
  }
  const related = order([left, right], kind).filter((i) => connects(i, left, kind) || connects(i, right, kind))
  const example = focus ?? related.find((i) => mine.answers[i] !== null && other.answers[i] !== null) ?? related[0]
  return (
    <VStack align="stretch" gap="4" id="summary" scrollMarginTop="24">
      <Box>
        <Text color="fg.muted">
          {leading
            ? tr('По ведущим чертам двух профилей', 'From your leading traits')
            : tr(
              'Выбранные шкалы · не обе входят в тройку ведущих. Сценарий имеет смысл, если вы узнаёте себя.',
              'Selected scales · at least one is outside the top three. Use this scenario only if it feels familiar.',
            )}
        </Text>
        <Text aria-live="polite" fontFamily="Georgia, serif" fontSize={{ base: '3xl', md: '4xl' }} lineHeight="short">
          {left === right
            ? tr('Общая черта — ', 'Shared trait — ') + strength(left)
            : strength(left) + ' × ' + strength(right)}
        </Text>
      </Box>
      <Box maxW="74ch" fontSize="lg">
        <Text>
          <strong>{tr('Что помогает. ', 'Strength. ')}</strong>
          {plus}
        </Text>
        <Text mt="2">
          <strong>{tr('Где сложнее. ', 'Possible friction. ')}</strong>
          {risk}
        </Text>
      </Box>
      {contact
        ? (
          <>
            <Text fontWeight="semibold">
              {tr('После паузы · по вашим ответам', 'After a pause · based on your answers')}
            </Text>
            <Duo
              host={room.host}
              name={name}
              first={reconnect(mine.contact!, other.contact, lang)}
              second={reconnect(other.contact!, mine.contact, lang)}
            />
          </>
        )
        : focus !== undefined
        ? (
          <>
            <Text fontWeight="semibold">
              {topic(focus, lang, kind).title} ·{' '}
              {tr('что можно сказать по вашим ответам', 'what to say based on your answers')}
            </Text>
            <Duo
              host={room.host}
              name={name}
              first={phrase(mine, other, focus, kind, lang)}
              second={phrase(other, mine, focus, kind, lang)}
            />
          </>
        )
        : <Duo host={room.host} name={name} first={first} second={second} />}
      <Text>
        {tr(
          'После разговора спросите друг друга «Удалось ли мне сказать, чего я хочу, и услышать тебя?»',
          'Afterwards ask each other “Did I get to say what I wanted and hear you too?”',
        )}
      </Text>
      <Box borderInlineStartWidth="3px" ps="3" color="fg.muted" fontSize="sm">
        <Text>{tr('Вы', 'You')} · {source(mine, left)}</Text>
        <Text>{name} · {source(other, right)}</Text>
      </Box>
      {(optionsFor(mine).length > 1 || optionsFor(other).length > 1) && (
        <details>
          <summary>
            {tr('Другие сочетания черт', 'Other trait combinations')}
          </summary>
          <Text color="fg.muted" fontSize="sm" mt="2">
            {tr('★ Ведущие черты. Выберите по одной для каждого.', '★ Leading traits. Pick one for each of you.')}
          </Text>
          {[mine, other].map((sheet, i) => (
            <Box key={i} mt="3">
              <Text mb="1">{i ? name : tr('Вы', 'You')}</Text>
              <Wrap>
                {optionsFor(sheet).map((c) => (
                  <Choice
                    key={c}
                    aria-pressed={c === (i ? right : left)}
                    onClick={() => {
                      if (i) { setB(c) }
                      else { setA(c) }
                    }}
                  >
                    {sheet.traits.includes(c) ? '★ ' : ''}
                    {strength(c)} · {c}
                  </Choice>
                ))}
              </Wrap>
            </Box>
          ))}
          <Choice asChild mt="4">
            <a href="#summary">{tr('К разбору ↑', 'Back to the analysis ↑')}</a>
          </Choice>
        </details>
      )}
      {tailored && (
        <details>
          <summary>{tr('Что попробовать с учётом черт', 'Suggestions based on traits')}</summary>
          <Duo host={room.host} name={name} first={first} second={second} />
        </details>
      )}
      <Wrap>
        {example !== undefined && <Choice onClick={() => select(example)}>{topic(example, lang, kind).title} ↓</Choice>}
        <Choice asChild>
          <a href="#charts">{tr('Радар и триады', 'Radar and triads')} ↓</a>
        </Choice>
      </Wrap>
      <Text fontSize="sm" color="fg.muted">
        {tr(
          'Это возможный сценарий. Сверьте его с тем, как вы сами описали ситуацию ниже. Опрос о привычках не меняет баллы теста.',
          'This is a possibility. Check it against your own answers below. Everyday preferences do not change test scores.',
        )}
      </Text>
    </VStack>
  )
}

export function ContactPlan({ room, move, busy }: Interaction) {
  const { tr, lang } = useCopy()
  const { mine, other } = room.report
  if (!mine || !other) { return null }
  const me = mine.contact
  const them = other.contact
  const name = room.name || tr('Другой участник', 'Your friend')
  const options: Record<Contact, string> = {
    message: tr('Трудно начать, проще ответить в чате', 'It’s easier to reply by text'),
    initiate: tr('Могу написать первым', 'I can text first'),
    schedule: tr('Хочу назначить время', 'I’d like to set a time'),
    space: tr('Мне нужна пауза без напоминаний', 'I need space without reminders'),
  }
  return (
    <VStack align="stretch" gap="3" borderBlockWidth="1px" py="5" id="contact" scrollMarginTop="24">
      <Title>{tr('Кто начнёт разговор после паузы?', 'Who reaches out after a pause?')}</Title>
      <Text>
        {tr(
          'Если каждый ждёт первого шага, разговор может так и не начаться. Выберите, что вам посильно. Ответы откроются, когда выберут оба.',
          'If each waits for the other, a talk may never happen. Choose what feels possible. Both answers appear once you each choose.',
        )}
      </Text>
      {room.report.plan?.index === CONTACT_PLAN && (
        <Text>
          {tr(
            'При смене ответа договорённость о паузе закроется.',
            'Changing this answer ends the agreement about pauses.',
          )}
        </Text>
      )}
      <Wrap>
        {(Object.keys(options) as Contact[]).map((value) => (
          <Choice
            key={value}
            disabled={busy}
            aria-pressed={me === value}
            onClick={() => move({ type: 'contact', value: me === value ? null : value })}
          >
            {options[value]}
          </Choice>
        ))}
      </Wrap>
      {me && them
        ? (
          <>
            <Text>{name} · {options[them]}</Text>
            {mine.traits.length && other.traits.length
              ? (
                <Choice asChild>
                  <a href="#summary">{tr('Посмотреть действия для обоих ↑', 'See both actions ↑')}</a>
                </Choice>
              )
              : (
                <Duo
                  host={room.host}
                  name={name}
                  first={reconnect(me, them, lang)}
                  second={reconnect(them, me, lang)}
                />
              )}
          </>
        )
        : (
          <>
            {me && (
              <Text role="status">
                {tr('Ваш выбор сохранён. Пока нет второго ответа.', 'Saved. Waiting for the second answer.')}
              </Text>
            )}
            <Text>
              {tr(
                'Можно заранее сохранить два коротких ответа. «+» — готовность переписываться, «⏸» — нужна пауза. Сначала договоритесь, что эти знаки значат для вас обоих.',
                'Save two short replies in advance. “+” for text and “⏸” for a pause. Agree what they mean together first.',
              )}
            </Text>
          </>
        )}
      <Box fontSize="sm">
        <Text>
          <strong>{tr('Если ответа нет. ', 'If there’s no reply. ')}</strong>
          {tr(
            'Заранее выберите предел ожидания, например 20 минут. Потом каждый возвращается к своим делам без повторных сообщений. Молчание не означает согласия.',
            'Agree on a limit, say 20 minutes. Then each returns to their own plans without more messages. Silence does not mean yes.',
          )}
        </Text>
        <Text mt="2">
          {tr(
            'При отказе остановитесь. Если дважды не получилось, в спокойный момент предложите обменяться одной запиской или отменить договорённость.',
            'Stop if either declines. After two missed attempts, choose a calm moment to suggest exchanging one note each or dropping the plan.',
          )}
        </Text>
      </Box>
    </VStack>
  )
}
