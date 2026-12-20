'use client'
import { Box, Grid, Text, VStack, Wrap } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { getScaleDisplayCode, getScaleName, type PersonalityTypeCode as Code } from '../_data/personality-types'
import { formatProfilePercent, getProfileDefinitionKey } from '../_lib/profile-sections'
import type { Insight } from './interactions'
import type { Point } from './model'
import { axes, coordinates, dark, light, type Mode, segments } from './overlay'
import { Choice, Title, useCopy } from './ui'

type Data = {
  mine: Point[]
  other: Point[]
  host: boolean
  name: string
  focus?: Insight
  insights?: Insight[]
  onSelect?: (item: Insight) => void
}
function Chart({ mine, other, host, name, triads, focus, insights, onSelect }: Data & { triads: boolean }) {
  const { lang, tr } = useCopy()
  const t = useTranslations('profileSections')
  const highlighted = focus
    ? [focus.left.code, focus.right.code, focus.extraLeft?.code, focus.extraRight?.code].filter((c): c is Code => !!c)
    : []
  const [mode, setMode] = useState<Mode>(() =>
    triads ? 'both' : highlighted.some((c) => !axes('character').includes(c)) ? 'all' : 'character'
  )
  const [picked, pick] = useState<Code | undefined>(() => highlighted.find((c) => axes(mode).includes(c)))
  const fullRadar = mode === 'all'
  const codes = axes(mode)
  const groups = mode === 'both' ? [light, dark] : [codes]
  const label = (c: Code) => getScaleDisplayCode(c, { triadAlias: triads })
  const full = (c: Code) =>
    getScaleName(c, triads ? { audience: 'construct', triadAlias: true } : { audience: 'user' }, lang === 'ru')
  const at = (code: Code, value: number) => coordinates(code, codes, triads, value)
  const xy = (code: Code, value: number) => {
    const { x, y } = at(code, value)
    return x + ',' + y
  }
  const value = (rows: Point[], c: Code) => rows.find((p) => p.code === c)?.score
  const fmt = (rows: Point[], c: Code) => {
    const v = value(rows, c)
    return v === undefined ? '—' : formatProfilePercent(v, lang)
  }
  const delta = (c: Code) => Math.abs((value(mine, c) ?? NaN) - (value(other, c) ?? NaN))
  const common = codes.filter((c) => Number.isFinite(delta(c))).sort((a, b) => delta(b) - delta(a))
  const active = picked && codes.includes(picked) ? picked : common[0] ?? codes[0]
  const related =
    insights?.filter((item) =>
      [item.left, item.right, item.extraLeft, item.extraRight].some((point) => point?.code === active)
    ) ?? []
  const linked = focus && related.includes(focus) ? focus : related[0]
  const options: Mode[] = triads ? ['both', 'light', 'dark'] : ['character', 'all']
  const labels = {
    both: tr('Обе', 'Both'),
    light: tr('Светлая', 'Light'),
    dark: tr('Тёмная', 'Dark'),
    character: tr('Характер', 'Character'),
    all: tr('Весь профиль', 'Full profile'),
  }
  const title = triads ? tr('Триады', 'Triads') : tr('Радар', 'Radar')
  const you = tr('Вы', 'You')
  const people = [{ points: host ? mine : other, who: host ? you : name, color: 'teal.fg' }, {
    points: host ? other : mine,
    who: host ? name : you,
    color: 'orange.fg',
  }]
  return (
    <VStack align="stretch" gap="4" minW="0" borderWidth="1px" borderRadius="2xl" p={{ base: 3, md: 5 }}>
      <Title level={3}>{title}</Title>
      <Wrap role="group" aria-label={title} gap="1">
        {options.map((m) => (
          <Choice
            key={m}
            px="3"
            fontSize="sm"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m)
              pick(undefined)
            }}
          >
            {labels[m]}
          </Choice>
        ))}
      </Wrap>
      <Wrap justify="center" gap="4" fontSize="sm" fontWeight="semibold">
        {people.map((p, i) => <Text key={i} color={p.color} overflowWrap="anywhere">{i ? '■ ┄' : '● ━'} {p.who}</Text>)}
      </Wrap>
      {fullRadar && (
        <details>
          <Box asChild px="3" py="2.5" minH="44px" borderWidth="1px" rounded="lg" cursor="pointer">
            <summary>
              <strong>{tr('Шкала радара', 'Radar scale')}</strong> · {label(active)}
            </summary>
          </Box>
          <Box asChild mt="2" maxH="64" overflowY="auto" overscrollBehavior="contain" p="1">
            <ul>
              {codes.map((c) => (
                <li key={c}>
                  <Choice
                    aria-pressed={c === active}
                    variant={c === active ? 'solid' : 'plain'}
                    w="full"
                    justifyContent="start"
                    textAlign="start"
                    rounded="md"
                    px="3"
                    fontSize="sm"
                    onClick={(event) => {
                      pick(c)
                      const details = event.currentTarget.closest('details')
                      if (details) { details.open = false }
                      details?.querySelector('summary')?.focus()
                    }}
                  >
                    {label(c)} · {full(c)}
                  </Choice>
                </li>
              ))}
            </ul>
          </Box>
        </details>
      )}
      <Box maxW="400px" mx="auto" w="full">
        <svg viewBox="0 0 360 360" width="100%" role="group" aria-label={title}>
          <g stroke="currentColor" fill="none" opacity=".21">
            {[25, 50, 75, 100].map((n) =>
              groups.map((g) => <polygon key={n + g[0]} points={g.map((c) => xy(c, n)).join(' ')} />)
            )}
          </g>
          {codes.map((c) => (
            <line
              key={c}
              x1="180"
              y1="180"
              x2={at(c, 100).x}
              y2={at(c, 100).y}
              stroke="currentColor"
              strokeWidth={active === c || highlighted.includes(c) ? 2 : 1}
              opacity={active === c || highlighted.includes(c) ? .7 : .16}
            />
          ))}
          {people.map(({ points, color }, i) => (
            <Box key={i} asChild color={color}>
              <g>
                {groups.map((g) => {
                  const edges = segments(g, points)
                  return (
                    <g key={g[0]}>
                      {edges.length === g.length && (
                        <polygon
                          fill="currentColor"
                          opacity=".095"
                          points={g.map((c) => xy(c, value(points, c)!)).join(' ')}
                        />
                      )}
                      {edges.map(([a, b]) => (
                        <polyline
                          key={a}
                          points={xy(a, value(points, a)!) + ' ' + xy(b, value(points, b)!)}
                          stroke="currentColor"
                          strokeWidth="2.6"
                          fill="none"
                          strokeDasharray={i ? '6 4' : undefined}
                        />
                      ))}
                    </g>
                  )
                })}
                {codes.map((c) => {
                  const score = value(points, c)
                  if (score === undefined) { return null }
                  const { x, y } = at(c, score)
                  return i
                    ? (
                      <rect
                        key={c}
                        x={x - 5}
                        y={y - 5}
                        width="10"
                        height="10"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      />
                    )
                    : <circle key={c} cx={x} cy={y} r="4" fill="currentColor" />
                })}
              </g>
            </Box>
          ))}
          {(fullRadar ? [active] : codes).map((c) => {
            const { x, y } = at(c, 116)
            const mark = (
              <>
                <rect
                  x={x - 21}
                  y={y - 17}
                  width="42"
                  height="34"
                  rx="9"
                  fill="currentColor"
                  opacity={c === active ? .2 : highlighted.includes(c) ? .11 : 0}
                />
                <text
                  x={x}
                  y={y + 5}
                  textAnchor="middle"
                  fontWeight={active === c ? 800 : 550}
                  fontSize="16"
                  fill="currentColor"
                >
                  {label(c)}
                </text>
              </>
            )
            // На полном радаре шкалы выбираются через список, чтобы области нажатия не пересекались.
            if (fullRadar) { return <g key={c} aria-hidden="true">{mark}</g> }
            return (
              <g
                key={c}
                role="button"
                tabIndex={active === c ? 0 : -1}
                data-axis={c}
                aria-label={label(c) + ' · ' + full(c)}
                aria-pressed={active === c}
                style={{ cursor: 'pointer' }}
                onClick={() => pick(c)}
                onKeyDown={(e) => {
                  if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
                    e.preventDefault()
                    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
                    const index = e.key === 'Home'
                      ? 0
                      : e.key === 'End'
                      ? codes.length - 1
                      : (codes.indexOf(c) + step + codes.length) % codes.length
                    const next = codes[index]
                    pick(next)
                    e.currentTarget.ownerSVGElement?.querySelector<SVGGElement>('[data-axis="' + next + '"]')?.focus()
                  }
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    pick(c)
                  }
                }}
              >
                {mark}
              </g>
            )
          })}
        </svg>
      </Box>
      <Box aria-live="polite" bg="bg.subtle" p="4" borderRadius="xl" overflowWrap="anywhere">
        <Text fontWeight="bold">{label(active)} · {full(active)}</Text>
        <Text my="1">{you} {fmt(mine, active)} · {name} {fmt(other, active)}</Text>
        <Text fontSize="sm">{t(getProfileDefinitionKey(active))}</Text>
        {linked && (
          <Box mt="3">
            <Text fontSize="sm" fontWeight="medium" mb="2">{linked.risk}</Text>
            <Choice fontSize="sm" px="3" onClick={() => onSelect?.(linked)}>{linked.title} →</Choice>
          </Box>
        )}
        {!linked && Number.isFinite(delta(active)) && (
          <Text mt="2" fontSize="sm">
            {tr('Разница в баллах', 'Score gap')} · {Number(delta(active).toFixed(1)).toLocaleString(lang)}{' '}
            {tr('из 100', 'out of 100')}
          </Text>
        )}
      </Box>
      {common.length > 1 && delta(common[0]) > delta(common[common.length - 1]) && (
        <Box>
          {[common[0], common[common.length - 1]].map((code, i) => (
            <Box key={code} asChild>
              <button
                type="button"
                style={{ display: 'block', textAlign: 'left', minHeight: 44 }}
                onClick={() => pick(code)}
              >
                {i ? tr('Ближе всего', 'Closest scores') : tr('Больше всего различаются', 'Largest difference')} ·{' '}
                <u>{full(code)}</u> ·{' '}
                <span style={{ whiteSpace: 'nowrap' }}>{fmt(mine, code)} / {fmt(other, code)}</span>
              </button>
            </Box>
          ))}
        </Box>
      )}
      {common.length < codes.length && (
        <Text fontSize="sm" color="fg.muted">
          {tr('Разрыв и прочерк означают, что пока мало ответов.', 'A gap or dash means there are too few answers.')}
        </Text>
      )}
      <details>
        <summary>{tr('Все значения', 'All values')} · {codes.length}</summary>
        <table
          style={{
            width: '100%',
            fontSize: '0.9rem',
            textAlign: 'start',
            tableLayout: 'fixed',
            overflowWrap: 'anywhere',
          }}
        >
          <thead>
            <tr>
              <th style={{ width: '54%' }}>{title}</th>
              <th>{you}</th>
              <th>{name}</th>
            </tr>
          </thead>
          <tbody>
            {codes.map((c) => (
              <tr key={c}>
                <th scope="row" style={{ fontWeight: 400, paddingBlock: 6, paddingInlineEnd: 8 }}>
                  {label(c)} · {full(c)}
                </th>
                <td>{fmt(mine, c)}</td>
                <td>{fmt(other, c)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </VStack>
  )
}
export function Charts(data: Data) {
  const { tr } = useCopy()
  return (
    <VStack gap="4" align="stretch" id="charts" tabIndex={-1} scrollMarginTop="24">
      <Title>{tr('Ваши профили', 'Your profiles')}</Title>
      <Text maxW="70ch">
        {tr(
          'Выберите ось на графике или шкалу из списка в полном профиле. Чем дальше точка от центра, тем выше балл. Баллы описывают ваши ответы и не предсказывают отношения.',
          'Pick an axis on the chart or choose a scale from the full profile list. A point farther from the centre means a higher score. Scores describe your answers and cannot predict a relationship.',
        )}
      </Text>
      <Grid templateColumns={{ base: 'minmax(0,1fr)', lg: 'repeat(2,minmax(0,1fr))' }} gap="5" alignItems="start">
        <Chart {...data} triads={false} />
        <Chart {...data} triads />
      </Grid>
      <Text color="fg.muted" fontSize="sm" maxW="70ch">
        {tr(
          'ANT на радаре и PSY в тёмной триаде — один показатель. NAR тоже повторяется. SAD и MAS видны в полном профиле.',
          'ANT on the radar and PSY in the dark triad share one score. NAR also appears twice. See SAD and MAS in the full profile.',
        )}
      </Text>
    </VStack>
  )
}
