'use client'
import { Link } from '@/i18n/navigation'
import { Box, Grid, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { getScaleName, STATE_CODES } from '../_data/personality-types'
import { formatProfilePercent, getProfileDefinitionKey } from '../_lib/profile-sections'
import { Charts } from './charts'
import { ContextPicker } from './context'
import { pitfalls, recovery } from './interaction-scenes'
import { analyse, contrast, type Insight } from './interactions'
import type { Kind, Point } from './model'
import { Duo } from './overview'
import { Choice, Title, useCopy } from './ui'

type Profiles = { mine: Point[]; other: Point[]; name: string; host: boolean }
export function SharedReport({ kind, ...profiles }: Profiles & { kind: Kind }) {
  const { tr } = useCopy()
  const [context, choose] = useState(kind)
  return (
    <VStack align="stretch" gap={{ base: '6', md: '8' }}>
      <Grid gap="3" alignItems="end" templateColumns={{ base: 'minmax(0,1fr)', md: 'minmax(0,1fr) auto' }}>
        <Box minW="0">
          <Text asChild fontFamily="Georgia, serif" fontSize={{ base: '3xl', md: '5xl' }} lineHeight="short">
            <h1>{tr('Ваша совместимость', 'Your compatibility')}</h1>
          </Text>
          <Text mt="1.5" overflowWrap="anywhere" color="fg.muted" fontWeight="semibold">
            {tr('Вы и ', 'You and ')}
            {profiles.name}
          </Text>
        </Box>
        {(profiles.mine.length > 0 || profiles.other.length > 0) && (
          <Choice
            justifySelf="start"
            onClick={() => goTo('charts')}
          >
            {tr('Радар и триады', 'Radar and triads')} ↓
          </Choice>
        )}
      </Grid>
      <ContextPicker kind={context} choose={choose} preview />
      <ReportBody key={context} kind={context} {...profiles} />
    </VStack>
  )
}

function goTo(id: string) {
  requestAnimationFrame(() => {
    const el = document.getElementById(id)
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: 'start' })
  })
}

function insightId(row: Insight) {
  return row.left.code + '-' + row.right.code
}

function ReportBody({ kind, ...profiles }: Profiles & { kind: Kind }) {
  const { tr, lang } = useCopy()
  const explain = useTranslations('profileSections')
  const { mine, other, name, host } = profiles
  const insights = analyse(mine, other, kind, lang)
  const [selection, select] = useState('')
  const [chartTarget, target] = useState({ id: '', revision: 0 })
  const active = insights.find((row) => insightId(row) === selection) ?? insights[0]
  const focus = insights.find((row) => insightId(row) === chartTarget.id)
  const show = (row: Insight) => {
    target((prev) => ({ id: insightId(row), revision: prev.revision + 1 }))
    select(insightId(row))
    goTo('interaction')
  }
  function label(p: Point) {
    return getScaleName(p.code, { audience: 'user' }, lang === 'ru')
  }
  function source(p: Point) {
    return label(p) + ' · ' + p.code + ' ' + formatProfilePercent(p.score, lang)
  }
  function relation(row: Insight) {
    if (row.left.code !== row.right.code) { return tr('Как черты влияют друг на друга', 'How traits interact') }
    return Math.abs(row.left.score - row.right.score) >= contrast
      ? tr('Разная выраженность', 'Different levels')
      : tr('Общая черта', 'Shared trait')
  }
  const highlights = [
    {
      title: tr('Что вас объединяет', 'Common ground'),
      row: insights.find((r) =>
        r !== active && r.left.code === r.right.code && Math.abs(r.left.score - r.right.score) < contrast
      ),
    },
    {
      title: tr('Как вы дополняете друг друга', 'Complementary traits'),
      row: insights.find((r) => r !== active && r.left.code !== r.right.code),
    },
    {
      title: tr('Где ожидания могут расходиться', 'Potential differences'),
      row: insights.find((r) =>
        r !== active && r.left.code === r.right.code && Math.abs(r.left.score - r.right.score) >= contrast
      ),
    },
  ].filter((item) => item.row)
  const more = insights.filter((row) => row !== active && !highlights.some((item) => item.row === row))
  const featured = more.filter((row, i) => more.findIndex((item) => item.theme === row.theme) === i)
  const remaining = more.filter((row) => !featured.includes(row))
  const reminders = insights.filter((r, i) => insights.findIndex((item) => item.theme === r.theme) === i).slice(0, 3)
  const states = STATE_CODES.filter((code) => [...mine, ...other].some((p) => p.code === code))
  const score = (rows: Point[], code: Point['code']) => {
    const point = rows.find((p) => p.code === code)
    return point ? formatProfilePercent(point.score, lang) : '—'
  }
  function situation(row: Insight) {
    return (
      <Box
        asChild
        key={insightId(row)}
        px="4"
        py="4"
        borderWidth="1px"
        rounded="xl"
        textAlign="start"
        w="full"
        _hover={{ bg: 'bg.subtle' }}
      >
        <button type="button" onClick={() => show(row)}>
          <Text asChild display="block" fontSize="sm" color="teal.fg">
            <span>
              {row.left.code} × {row.right.code} · {relation(row)}
            </span>
          </Text>
          <Text asChild display="block" fontWeight="semibold" mt="1">
            <span>{row.title} →</span>
          </Text>
          <Text asChild display="block" color="fg.muted" fontSize="sm" mt="1">
            <span>{row.plus}</span>
          </Text>
        </button>
      </Box>
    )
  }
  return (
    <>
      {active
        ? (
          <VStack id="interaction" tabIndex={-1} align="stretch" gap={{ base: '5', md: '6' }} scrollMarginTop="24">
            <Box borderTopWidth="1px" pt={{ base: '5', md: '6' }} aria-live="polite">
              <Text color="teal.fg" fontWeight="medium" fontSize="sm">
                {relation(active)} · {active.left.code} × {active.right.code}
              </Text>
              <Title>{active.title}</Title>
              <Text mt="3" maxW="70ch">
                <strong>{tr('Что помогает. ', 'What helps. ')}</strong>
                {active.plus}
              </Text>
              <Text mt="3" maxW="70ch">
                <strong>{tr('Где можно застрять. ', 'Where things may stall. ')}</strong>
                {active.risk}
              </Text>
            </Box>
            {active.mine === active.theirs
              ? (
                <Box bg="teal.subtle" rounded="xl" p={{ base: '4', md: '5' }}>
                  <Text fontWeight="bold">{tr('Каждому из вас', 'For both of you')}</Text>
                  <Text mt="2" maxW="70ch">{active.mine}</Text>
                </Box>
              )
              : <Duo first={active.mine} second={active.theirs} name={name} host={host} />}

            <Box borderInlineStartWidth="3px" borderColor="teal.muted" ps="4" maxW="70ch">
              <Text fontWeight="semibold">{tr('Попробуйте вместе', 'Try together')}</Text>
              <Text mt="1">{active.example}</Text>
              <Text mt="2">
                <strong>{tr('Что может помешать. ', 'What may backfire. ')}</strong>
                {pitfalls[kind][active.theme][lang === 'ru' ? 0 : 1]}
              </Text>
              <details style={{ marginTop: 8 }}>
                <summary>{tr('Если не получилось', 'If that didn’t work')}</summary>
                <Text mt="2">{recovery[active.theme][lang === 'ru' ? 0 : 1]}</Text>
              </details>
            </Box>
            <Box borderTopWidth="1px" pt="4" fontSize="sm" overflowWrap="anywhere">
              <Text fontWeight="semibold" mb="1">{tr('На чём основан разбор', 'Behind this suggestion')}</Text>
              <Text color={host ? 'teal.fg' : 'orange.fg'}>
                {tr('Вы', 'You')} · {source(active.left)}
                {active.extraLeft && ' + ' + source(active.extraLeft)}
              </Text>
              <Text color={host ? 'orange.fg' : 'teal.fg'}>
                {name} · {source(active.right)}
                {active.extraRight && ' + ' + source(active.extraRight)}
              </Text>
              <details style={{ marginTop: 6 }}>
                <summary>{tr('Что измеряют эти шкалы', 'What these scales measure')}</summary>
                {[...new Set([active.left.code, active.right.code, active.extraLeft?.code, active.extraRight?.code])]
                  .map((code) =>
                    code && (
                      <Text mt="2" key={code}>
                        <strong>{code}</strong> · {explain(getProfileDefinitionKey(code))}
                      </Text>
                    )
                  )}
              </details>
              <Text mt="3" color="fg.muted" maxW="70ch">
                {tr(
                  'Это возможная ситуация по результатам теста. У вас она может проявляться иначе.',
                  'This is a possible pattern based on your scores. Your experience may differ.',
                )}
              </Text>
              <Box display="flex" flexWrap="wrap" gap="2" mt="3">
                <Choice
                  fontSize="sm"
                  onClick={() => {
                    target((prev) => ({ id: insightId(active), revision: prev.revision + 1 }))
                    goTo('charts')
                  }}
                >
                  {tr('Показать эти шкалы', 'Show these scales')} ↓
                </Choice>
                {more.length > 0 && (
                  <Choice variant="plain" fontSize="sm" onClick={() => goTo('situations')}>
                    {tr('Другие ситуации', 'More situations')} ↓
                  </Choice>
                )}
              </Box>
            </Box>
          </VStack>
        )
        : (
          <Box bg="bg.subtle" p="5" rounded="xl">
            <Title>
              {!mine.length || !other.length
                ? tr('Пока мало данных для парного разбора', 'Not enough evidence for a joint reading')
                : tr('Сравнение по отдельным шкалам', 'Scale-by-scale comparison')}
            </Title>
            <Text my="2">
              {tr(
                'Для конкретного совета нужны подходящие сочетания измеренных черт у обоих. Доступные баллы обновятся после основного теста.',
                'Specific advice needs a matching combination of measured traits in both profiles. Scores update after the main test.',
              )}
            </Text>
            {!mine.length && (
              <Choice asChild>
                <Link href="/test">{tr('Перейти к тесту', 'Go to test')}</Link>
              </Choice>
            )}
          </Box>
        )}
      {highlights.length > 0 && (
        <Grid templateColumns={{ base: '1fr', md: 'repeat(' + highlights.length + ',minmax(0,1fr))' }} gap="3">
          {highlights.map(({ title, row }) =>
            row && (
              <Box
                key={title}
                asChild
                borderWidth="1px"
                rounded="xl"
                p="4"
                textAlign="start"
                _hover={{ bg: 'bg.subtle' }}
              >
                <button
                  type="button"
                  onClick={() => show(row)}
                >
                  <Text asChild display="block" fontWeight="semibold" mb="2">
                    <span>{title}</span>
                  </Text>
                  <Text asChild display="block" mb="2">
                    <span>
                      {row.left.code === row.right.code && Math.abs(row.left.score - row.right.score) >= contrast
                        ? row.risk
                        : row.plus}
                    </span>
                  </Text>
                  <Text asChild color="teal.fg" fontSize="sm">
                    <span>{row.title} →</span>
                  </Text>
                </button>
              </Box>
            )
          )}
        </Grid>
      )}
      {(mine.length > 0 || other.length > 0) && (
        <Charts key={chartTarget.revision} {...profiles} insights={insights} focus={focus} onSelect={show} />
      )}
      {states.length > 0 && (
        <Box>
          <Text fontWeight="semibold">{tr('Состояния могут меняться', 'States can change')}</Text>
          <Text fontSize="sm" color="fg.muted" maxW="70ch">
            {tr(
              'Эти показатели описывают отдельный период и не участвуют в подборе советов.',
              'These scores reflect a particular period and are excluded from advice.',
            )}
          </Text>
          {states.map((code) => (
            <Text key={code} fontSize="sm" overflowWrap="anywhere">
              {getScaleName(code, { audience: 'user' }, lang === 'ru')} · {tr('Вы', 'You')} {score(mine, code)} · {name}
              {' '}
              {score(other, code)}
            </Text>
          ))}
        </Box>
      )}
      {more.length > 0 && (
        <VStack id="situations" tabIndex={-1} scrollMarginTop="24" align="stretch" gap="3">
          <Title>{tr('Другие ситуации', 'More situations')}</Title>
          <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap="3">{featured.map(situation)}</Grid>
          {remaining.length > 0 && (
            <details>
              <summary>{tr('Все остальные сочетания', 'All remaining combinations')} · {remaining.length}</summary>
              <Grid mt="3" templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap="3">{remaining.map(situation)}</Grid>
            </details>
          )}
        </VStack>
      )}
      {reminders.length > 1 && (
        <details>
          <summary>{tr('Памятка для двоих', 'Quick guide for both of you')}</summary>
          <VStack align="stretch" gap="4" mt="3">
            {reminders.map((row) => (
              <Box key={insightId(row)}>
                <Text fontWeight="semibold" mb="2">{row.title}</Text>
                {row.mine === row.theirs
                  ? <Text>{row.mine}</Text>
                  : <Duo first={row.mine} second={row.theirs} host={host} name={name} />}
              </Box>
            ))}
          </VStack>
        </details>
      )}
    </>
  )
}
