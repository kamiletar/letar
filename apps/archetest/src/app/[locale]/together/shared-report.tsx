'use client'
import { Box, Grid, Text, VStack, Wrap } from '@chakra-ui/react'
import { useState } from 'react'
import { Charts } from './charts'
import { contactAgreement } from './guidance'
import type { Interaction } from './interview'
import { CONTACT_PLAN, type Sheet } from './model'
import { ContactPlan, Duo, Overview } from './overview'
import { Practice } from './practice'
import { ProfileScenarios } from './profile-scenarios'
import { offerWorkHelp, phrase } from './situations'
import { appreciation, connects, order, reading, relation, support, thanksFromMe, topic } from './topics'
import { Choice, Title, useCopy } from './ui'

export function SharedReport(props: Interaction) {
  const { room, move, busy } = props
  const { mine, other, kind, plan } = room.report
  const { lang, tr, strength } = useCopy()
  const key = ['archetest', 'topic', room.viewerId, room.id, room.report.generation].join(':')
  const [selected, setSelected] = useState<number>(() => {
    try {
      const id = Number(sessionStorage.getItem(key) ?? -1)
      if (Number.isInteger(id) && id >= 0 && id < CONTACT_PLAN) { return id }
    } catch { /* Можно смотреть без хранилища. */ }
    return -1
  })
  function remember(i: number) {
    setSelected(i)
    try {
      sessionStorage.setItem(key, String(i))
    } catch { /* Состояние остаётся во вкладке. */ }
  }
  if (!mine || !other) { return null }
  const all = order([...mine.traits, ...other.traits], kind)
  const together = all.filter((i) => relation(mine, other, i, kind) !== 'missing')
  const live = room.report.friend === 'live'
  const name = room.name || tr('Другой участник', 'Your friend')
  const contactPlan = plan?.index === CONTACT_PLAN
  const careGap = together.includes(10) && together.includes(4)
    && (!support(mine, other)?.match || !support(other, mine)?.match)
  const id = selected >= 0 ? selected : (contactPlan ? undefined : plan?.index) ?? room.report.pending[0]
    ?? (careGap ? 10 : undefined) ?? together.find((i) => mine.answers[i] !== other.answers[i]) ?? together[0] ?? all[0]
  function select(i: number) {
    remember(i)
    requestAnimationFrame(() => {
      const el = document.getElementById('together-topic')
      el?.focus()
      el?.scrollIntoView({ block: 'start' })
    })
  }
  const item = reading(mine, other, id ?? 0, lang, kind)
  const shared = mine.traits.filter((code) => other.traits.includes(code))
  const groups = {
    alike: tr('Что нас объединяет', 'Common ground'),
    different: tr('Разные ответы', 'Different answers'),
    talk: tr('Что стоит обсудить', 'Worth discussing'),
    missing: tr('Можно уточнить', 'Optional questions'),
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
        {live && <Text mt="1" fontWeight="medium">{phrase(giver, receiver, 10, kind, lang)}</Text>}
      </Box>
    )
  }
  function voice(person: Sheet, first: boolean) {
    const answer = person.answers[id]
    const guess = person.guesses?.[id]
    const actual = (first ? other : mine)?.answers[id]
    return (
      <Box
        bg={first === room.host ? 'teal.subtle' : 'orange.subtle'}
        color={first === room.host ? 'teal.fg' : 'orange.fg'}
        borderRadius="2xl"
        p={{ base: 5, md: 6 }}
      >
        <Text fontWeight="bold">
          {first
            ? tr('Ваш ответ', 'Your answer')
            : kind === 'work'
            ? tr('Ответ коллеги', 'Their answer')
            : live
            ? name
            : tr('Ответ собеседника', 'Their answer')}
        </Text>
        <Text fontFamily="Georgia, serif" fontSize="2xl" lineHeight="short" my="3">{item.answers[answer!]}</Text>
        {live && (
          <Box>
            <Text fontWeight="semibold">{tr('Можно сказать', 'Try saying')}</Text>
            <Text>{phrase(person, (first ? other : mine)!, id, kind, lang)}</Text>
          </Box>
        )}
        {!live && person.traits.filter((t) => connects(id, t, kind)).map((t) => <Text key={t}>{strength(t)}</Text>)}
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
        <details>
          <summary>{tr('Как поблагодарить', 'Ways to say thanks')}</summary>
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
        </details>
      </Box>
    )
  }
  return (
    <VStack gap="5" align="stretch">
      {live && (
        <>
          <Text asChild fontFamily="Georgia, serif" fontSize={{ base: '3xl', md: '5xl' }} lineHeight="short">
            <h1>{tr('Ваша совместимость', 'Your compatibility')}</h1>
          </Text>
          <Overview room={room} select={select} focus={together.includes(id) ? id : undefined} />
          {room.report.pending.length > 0 && (
            <Wrap align="center">
              <Text>{tr('Друг уже ответил', 'Your friend has answered')}</Text>
              {room.report.pending.map((i) => (
                <Choice key={i} onClick={() => select(i)}>{topic(i, lang, kind).title} ↓</Choice>
              ))}
            </Wrap>
          )}
          <ContactPlan {...props} />
          {mine.contact && other.contact && (!plan || contactPlan) && (
            <Box>
              {contactPlan ? <Practice {...props} index={CONTACT_PLAN} /> : (
                <>
                  <Text mb="3">{contactAgreement(mine.contact, other.contact, lang)}</Text>
                  <Choice disabled={busy} onClick={() => move({ type: 'propose', index: CONTACT_PLAN, text: '' })}>
                    {tr('Предложить такой способ на неделю', 'Suggest this way to reconnect for a week')}
                  </Choice>
                </>
              )}
            </Box>
          )}
          {(mine.scores?.length || other.scores?.length)
            ? <Charts mine={mine.scores ?? []} other={other.scores ?? []} name={name} host={room.host} />
            : null}
          <ProfileScenarios first={mine.traits[0]} second={other.traits[0]} name={name} host={room.host} />
        </>
      )}
      <Title>
        {kind === 'work'
          ? tr('Как вам удобнее работать', 'How you work together')
          : live
          ? tr('Ваши ситуации', 'Your situations')
          : tr('Карта ваших привычек', 'Your everyday habits')}
      </Title>
      <Text>
        {tr(
          'Выберите тему. Ответы видны, когда на вопрос ответили оба.',
          'Choose a topic. Answers are visible once both respond.',
        )}
      </Text>
      {!live && (mine.traits.length + other.traits.length) > 0 && (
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
          <Title>{tr('Как поддержать друг друга', 'Support in both directions')}</Title>
          {care(mine, other, true)}
          {care(other, mine, false)}
          {kind === 'work'
            ? (
              <>
                <Text fontWeight="semibold">{tr('Что сказать в следующий раз', 'What to say next time')}</Text>
                <Duo
                  host={room.host}
                  name={tr('Коллега', 'Your colleague')}
                  first={offerWorkHelp(other, lang)}
                  second={offerWorkHelp(mine, lang)}
                />
              </>
            )
            : <Text>{topic(4, lang, kind).plan}</Text>}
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
                key === 'missing' && !live
                  ? <Text key={i} color="fg.muted">{topic(i, lang, kind).title}</Text>
                  : (
                    <Choice
                      key={i}
                      aria-pressed={id === i}
                      onClick={() => select(i)}
                    >
                      {topic(i, lang, kind).title}
                      {key === 'missing' && mine.answers[i] !== null ? ' ✓' : ''}
                    </Choice>
                  )
              )}
            </Wrap>
          </Box>
        )
      })}
      {live && (
        <Box id="together-topic" tabIndex={-1} scrollMarginTop="24">
          <Title>{item.question}</Title>
          <Text my="2" color="fg.muted">
            {tr(
              'Друг увидит, какую тему вы выбрали. Чтобы убрать ответ, нажмите ещё раз.',
              'Your friend sees the topic you picked. Select the answer again to remove it.',
            )}
          </Text>
          {plan?.index === id && (
            <Text>
              {tr(
                'Изменение ответа снимет договорённость по этой теме.',
                'Changing your answer will cancel this topic’s agreement.',
              )}
            </Text>
          )}
          <VStack align="stretch" gap="2" mt="3">
            {item.answers.map((answer, value) => (
              <Choice
                key={answer}
                disabled={busy}
                aria-pressed={mine.answers[id] === value}
                onClick={() => {
                  remember(id)
                  void move({ type: 'answer', index: id, value: mine.answers[id] === value ? null : value })
                }}
              >
                {answer}
              </Choice>
            ))}
          </VStack>
          {mine.answers[id] !== null && (
            <Text mt="2" role="status">
              {other.answers[id] === null
                ? tr('Ответ сохранён. Ждём второго ответа.', 'Saved. Waiting for the other answer.')
                : tr('Оба ответили', 'Both answered')}
            </Text>
          )}
        </Box>
      )}
      {!together.includes(id)
        ? live ? null : (
          <Text>
            {tr(
              'Общих ответов пока нет. Можно отозвать ответы и выбрать тему вместе.',
              'No shared answers yet. You can withdraw and choose a topic together.',
            )}
          </Text>
        )
        : (
          <>
            <Box
              id={live ? undefined : 'together-topic'}
              tabIndex={-1}
              pt="5"
              borderTopWidth="1px"
              scrollMarginTop="24"
            >
              <Text color="teal.fg" mb="2">{groups[relation(mine, other, id, kind)]} · {item.title}</Text>
              {!live && <Title>{item.question}</Title>}
              <Grid gap="4" templateColumns={{ base: '1fr', md: '1fr 1fr' }} my="5">
                {voice(mine, true)}
                {voice(other, false)}
              </Grid>
              <Text fontSize="lg" maxW="70ch">{item.insight}</Text>
              <Text mt="4" fontWeight="bold">{tr('Спросите друг друга', 'Ask each other')}</Text>
              <Text fontSize="xl">{item.ask}</Text>
            </Box>
          </>
        )}
      {!contactPlan && (plan || together.includes(id)) && <Practice {...props} index={id} />}
      {!live && (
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
      )}
    </VStack>
  )
}
