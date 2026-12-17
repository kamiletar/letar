'use client'
import { Box, Grid, Text, VStack, Wrap } from '@chakra-ui/react'
import { useState } from 'react'
import type { Interaction } from './interview'
import type { Sheet } from './model'
import { Practice } from './practice'
import { appreciation, connects, order, reading, relation, support, thanksFromMe, topic } from './topics'
import { Choice, Title, useCopy } from './ui'

export function SharedReport(props: Interaction) {
  const { room, move, busy } = props
  const { mine, other, kind, plan } = room.report
  const { lang, tr, strength } = useCopy()
  const [selected, setSelected] = useState<number>()
  if (!mine || !other) { return null }
  const all = order([...mine.traits, ...other.traits], kind)
  const together = all.filter((i) => relation(mine, other, i, kind) !== 'missing')
  const id = selected ?? plan?.index ?? together[0]
  const item = reading(mine, other, id ?? 0, lang, kind)
  const shared = mine.traits.filter((code) => other.traits.includes(code))
  const groups = {
    alike: tr('Что нас объединяет', 'Common ground'),
    different: tr('Чем мы дополняем друг друга', 'Different strengths'),
    talk: tr('Что стоит обсудить', 'Worth discussing'),
    missing: tr('Мало данных', 'Not enough information'),
  }
  function care(giver: Sheet, receiver: Sheet, first: boolean) {
    const comparison = support(giver, receiver)
    if (!comparison) { return null }
    return (
      <Box>
        <Text fontWeight="bold">
          {first
            ? tr('Как вы предлагаете помощь', 'How you offer help')
            : tr('Как предлагают помощь вам', 'How they offer help')}
        </Text>
        <Text>
          {topic(10, lang, kind).answers[comparison.offered]}
        </Text>
        <Text color="fg.muted">
          {comparison.match
            ? tr('Именно такая помощь и нужна.', 'That matches the help wanted.')
            : (
              <>
                {first ? tr('В ответе собеседника', 'Their preference') : tr('В вашем ответе', 'Your preference')} ·
                {' '}
                {topic(4, lang, kind).answers[comparison.wanted]}
              </>
            )}
        </Text>
      </Box>
    )
  }
  function voice(person: Sheet, first: boolean) {
    const answer = person.answers[id]
    const guess = person.guesses?.[id]
    const actual = (first ? other : mine)?.answers[id]
    return (
      <Box
        bg={first ? 'teal.subtle' : 'orange.subtle'}
        color={first ? 'teal.fg' : 'orange.fg'}
        borderRadius="2xl"
        p={{ base: 5, md: 6 }}
      >
        <Text fontWeight="bold">
          {first
            ? tr('Ваш ответ', 'Your answer')
            : kind === 'work'
            ? tr('Ответ коллеги', 'Their answer')
            : tr('Ответ собеседника', 'Their answer')}
        </Text>
        <Text fontFamily="Georgia, serif" fontSize="2xl" lineHeight="short" my="3">{item.answers[answer!]}</Text>
        {person.traits.filter((t) => connects(id, t, kind)).map((t) => <Text key={t}>{strength(t)}</Text>)}
        {other?.guesses && typeof guess === 'number' && (
          <Text my="3">
            {first ? tr('Ваша догадка', 'You guessed') : tr('Догадка собеседника', 'They guessed')} ·{' '}
            {item.answers[guess]}
            <br />
            {guess === actual
              ? tr('Совпало с ответом', 'That matches')
              : tr('Есть повод узнать друг друга лучше', 'Something new to discover')}
          </Text>
        )}
        <Box pt="3" mt="4" borderTopWidth="1px" borderColor="currentColor">
          <Text fontWeight="semibold">
            {thanksFromMe(kind, id, first)
              ? tr('Как можно поблагодарить', 'One way to say thanks')
              : tr('Что можно сказать вам', 'Something they might say to you')}
          </Text>
          <Text mt="1">
            {tr('«Спасибо, что ', '“Thank you for ')}
            {item.thanks[answer!].replace(/^что /, '')}
            {tr('».', '.”')}
          </Text>
        </Box>
      </Box>
    )
  }
  return (
    <>
      <Title>
        {kind === 'work'
          ? tr('Как вам удобнее работать', 'How you work together')
          : tr('Карта ваших привычек', 'Your everyday habits')}
      </Title>
      <Text>
        {tr(
          'Выберите ситуацию, чтобы увидеть оба ответа и идею для разговора. Сравниваем только то, чем вы оба решили поделиться.',
          'Choose a situation to see both answers and a conversation starter. Only topics you both chose to share are compared.',
        )}
      </Text>
      {(mine.traits.length + other.traits.length) > 0 && (
        <Box>
          <Text>
            <strong>{tr('Вы', 'You')}</strong> · {mine.traits.map(strength).join(', ') || '—'}
          </Text>
          <Text>
            <strong>{tr('Собеседник', 'The other person')}</strong> · {other.traits.map(strength).join(', ') || '—'}
          </Text>
          {other.traits.length > 0 && (
            <Box mt="4" borderInlineStartWidth="3px" borderColor="teal.emphasized" ps="4">
              <Text fontWeight="semibold">{tr('Вспомните и расскажите близкому', 'Think back and tell them')}</Text>
              {other.traits.map((code) => <Text key={code} mt="1">{appreciation(code, lang)}</Text>)}
              <Text mt="2" color="fg.muted">
                {tr('Начните со слов «Я до сих пор помню, как ты…»', 'Try starting with “I still remember when you…”')}
              </Text>
            </Box>
          )}
          {shared.length > 0 && (
            <Text mt="2">
              {tr('Вы оба отметили', 'You both shared')} {shared.map(strength).join(', ')}.{' '}
              {tr('Вспомните, когда это выручило вас обоих.', 'When did this help you both?')}
            </Text>
          )}
        </Box>
      )}
      {together.includes(4) && together.includes(10) && (
        <VStack p="5" align="stretch" bg="bg.subtle" borderRadius="xl" gap="3">
          {care(mine, other, true)}
          {care(other, mine, false)}
          <Text>
            {topic(4, lang, kind).plan}
          </Text>
        </VStack>
      )}
      {(['alike', 'different', 'talk', 'missing'] as const).map((key) => {
        const entries = all.filter((i) => relation(mine, other, i, kind) === key)
        if (!entries.length) { return null }
        return (
          <Box key={key}>
            <Text fontWeight="semibold" mb="2" color={key === 'missing' ? 'fg.muted' : 'fg'}>{groups[key]}</Text>
            <Wrap>
              {entries.map((i) =>
                key === 'missing'
                  ? <Text key={i} color="fg.muted">{topic(i, lang, kind).title}</Text>
                  : (
                    <Choice
                      key={i}
                      aria-pressed={id === i}
                      onClick={() => {
                        setSelected(i)
                        document.getElementById('together-topic')?.focus()
                      }}
                    >
                      {topic(i, lang, kind).title}
                    </Choice>
                  )
              )}
            </Wrap>
          </Box>
        )
      })}
      {together.length === 0
        ? (
          <Text>
            {tr(
              'Общих ответов пока нет. Можно отозвать ответы и выбрать тему вместе.',
              'No shared answers yet. You can withdraw and choose a topic together.',
            )}
          </Text>
        )
        : (
          <>
            <Box id="together-topic" tabIndex={-1} pt="5" borderTopWidth="1px" scrollMarginTop="24">
              <Text color="teal.fg" mb="2">{groups[relation(mine, other, id, kind)]} · {item.title}</Text>
              <Title>{item.question}</Title>
              <Grid gap="4" templateColumns={{ base: '1fr', md: '1fr 1fr' }} my="5">
                {voice(mine, true)}
                {voice(other, false)}
              </Grid>
              <Text fontSize="lg" maxW="70ch">{item.insight}</Text>
              <Text mt="4" fontWeight="bold">{tr('Спросите друг друга', 'Ask each other')}</Text>
              <Text fontSize="xl">{item.ask}</Text>
            </Box>
            <Practice {...props} index={id} />
          </>
        )}
      <details>
        <summary>{tr('Пересмотреть мои ответы', 'Revisit my answers')}</summary>
        <Text my="3">
          {tr(
            'Общий отчёт и договорённость закроются. Для нового обмена снова потребуется согласие обоих.',
            'This closes the shared report and removes the agreement. You will both need to confirm again.',
          )}
        </Text>
        <Choice disabled={busy} onClick={() => move({ type: 'withdraw' })}>
          {tr('Отозвать мои ответы', 'Withdraw my answers')}
        </Choice>
      </details>
    </>
  )
}
