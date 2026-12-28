'use client'

import { useShowClinicalNames } from '@/app/_hooks/use-psychologist'
import { Box, Collapsible, Heading, HStack, Text, useToken, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { LuChevronDown } from 'react-icons/lu'
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatProfilePercent } from '../_lib/profile-sections'
import { groupLegendPoints } from '../_lib/radar-legend'
import { groupRadarAxes, radarAxisLabel, radarSectorArc } from '../_lib/radar-sectors'
import { confidenceFromCount } from '../_lib/scoring-core'
import { RadarSectorLegend } from './radar-sectors'

/** С какого балла шкала считается выраженной (как `whenHigh` в карточках черт) */
const HIGH_SCORE = 40

interface ChartDataPoint {
  /** Код шкалы (PAR, SZD, …) — подпись оси */
  type: string
  /** Мягкое название + архетип: «Бдительный Страж» */
  label: string
  /** Клиническое название (показывается только админу/психологу) */
  clinicalLabel?: string
  value: number | null
  answered?: number | null
  /** Цвет кластера для точки */
  clusterColor?: string
}

interface PersonalityRadarChartProps {
  data: ChartDataPoint[]
  title: string
  color: string
  /** Опциональные данные для второго слоя (усреднённый) */
  comparisonData?: ChartDataPoint[]
  comparisonColor?: string
  comparisonTitle?: string
  /** Достоверность шкал (для визуальных индикаторов) */
  confidence?: Record<string, string>
  onScaleSelect?: (code: string) => void
  showCoverage?: boolean
  showSectors?: boolean
  selectedCode?: string
  children?: ReactNode
}

/** Точка данных recharts: код на оси, полные названия — для тултипа и расшифровки */
interface RadarPoint {
  code: string
  name: string
  clinical?: string
  value: number | null
  answered?: number | null
  comparison?: number | null
  lowConfidence: boolean
}

/** Ширина карты в двух колонках на планшете бывает меньше, чем на телефоне. */
function useChartWidth() {
  const container = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(true)
  useLayoutEffect(() => {
    if (!container.current) { return }
    // Измеряем до первого рендера осей. Иначе при возврате из истории Recharts
    // заменит сфокусированную подпись после первого вызова ResizeObserver.
    const update = (width: number) => {
      if (width > 0) { setCompact(width < 390) }
    }
    update(container.current.getBoundingClientRect().width)
    if (typeof ResizeObserver === 'undefined') { return }
    const observer = new ResizeObserver(([entry]) => update(entry.contentRect.width))
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])
  return { container, compact }
}

/**
 * Подпись оси — только код шкалы. Полное название — в `<title>` (нативная подсказка при
 * наведении) и в тултипе recharts. Длинные «Бдительный Страж (Параноидный)» на 22 осях
 * наезжали друг на друга и вылезали за экран телефона (аудит 2026-09-24).
 *
 * Выраженные шкалы (≥ 40%) — жирным, шкалы с малым числом ответов — приглушённым цветом.
 */
function AxisTick({
  x = 0,
  y = 0,
  payload,
  cx = 0,
  cy = 0,
  points,
  sectorsByFirstCode,
  isMobile,
  onScaleSelect,
  selectedCode,
}: {
  x?: number
  y?: number
  payload?: { value: string }
  cx?: number
  cy?: number
  points: Map<string, RadarPoint>
  sectorsByFirstCode: Map<string, ReturnType<typeof groupRadarAxes<string>>[number]>
  isMobile: boolean
  onScaleSelect?: (code: string) => void
  selectedCode?: string
}) {
  const locale = useLocale()
  const t = useTranslations('profileSections')
  const code = payload?.value ?? ''
  const point = points.get(code)
  const sector = sectorsByFirstCode.get(code)

  // Смещаем подпись наружу вдоль оси, чтобы она не лежала на сетке
  const dx = x - cx
  const dy = y - cy
  const dist = Math.hypot(dx, dy) || 1
  const offset = isMobile ? 10 : 14
  const tx = x + (dx / dist) * offset
  const ty = y + (dy / dist) * offset

  let textAnchor: 'start' | 'middle' | 'end' = 'middle'
  if (dx > 8) {
    textAnchor = 'start'
  } else if (dx < -8) {
    textAnchor = 'end'
  }

  const isHigh = (point?.value ?? 0) >= HIGH_SCORE
  // Один строковый child у <title>: массив детей рвёт гидратацию
  // (см. .claude/docs/react19-svg-title-array-children-hydration.md)
  const hint = point
    ? `${code} — ${point.name}${point.clinical ? ` (${point.clinical})` : ''}: ${
      point.value === null ? t('noData') : formatProfilePercent(point.value, locale)
    }`
    : code

  return (
    <g>
      {sector && (
        <path
          aria-hidden="true"
          className="radar-sector-arc"
          data-radar-sector={sector.title}
          d={radarSectorArc(cx, cy, Math.max(dist - 2, 1), Math.atan2(dy, dx), sector.points.length, points.size)}
        />
      )}
      <text
        x={tx}
        y={ty}
        textAnchor={textAnchor}
        dominantBaseline="central"
        role={onScaleSelect ? 'button' : undefined}
        aria-pressed={selectedCode ? code === selectedCode : undefined}
        tabIndex={onScaleSelect ? selectedCode && code !== selectedCode ? -1 : 0 : undefined}
        aria-label={onScaleSelect ? point?.name : undefined}
        data-radar-scale={onScaleSelect ? code : undefined}
        className={onScaleSelect ? 'radar-scale-link' : undefined}
        onClick={onScaleSelect && (() => onScaleSelect(code))}
        onKeyDown={onScaleSelect && ((event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            event.stopPropagation()
            onScaleSelect(code)
          } else if (selectedCode && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
            event.preventDefault()
            event.stopPropagation()
            const axes = Array.from(
              event.currentTarget.ownerSVGElement?.querySelectorAll<SVGTextElement>('[data-radar-scale]') ?? [],
            )
            const step = event.key === 'ArrowRight' ? 1 : -1
            const next = axes[(axes.indexOf(event.currentTarget) + step + axes.length) % axes.length]
            const nextCode = next?.dataset.radarScale
            if (nextCode) {
              const chart = next.closest('.result-drawing')
              next.focus()
              onScaleSelect(nextCode)
              // Recharts может пересоздать SVG-метки при смене выбранной оси.
              requestAnimationFrame(() => {
                if (!next.isConnected && document.activeElement === document.body) {
                  chart?.querySelector<SVGTextElement>('[data-radar-scale][tabindex="0"]')?.focus({
                    preventScroll: true,
                  })
                }
              })
            }
          }
        })}
        // style, а не SVG-атрибуты: атрибуты fill/font-weight перебиваются любым CSS-правилом
        // (замер: font-weight="700" давал вычисленные 400), а CSS-переменные темы гарантированно
        // работают только в CSS
        style={{
          fill: code === selectedCode ? 'var(--hz-self)' : point?.lowConfidence ? 'var(--hz-muted)' : 'var(--hz-ink)',
          opacity: point?.lowConfidence && !onScaleSelect ? 0.75 : 1,
          fontFamily: 'monospace',
          fontSize: isMobile ? 12 : 14,
          fontWeight: isHigh ? 700 : 500,
          letterSpacing: '0.02em',
          cursor: onScaleSelect ? 'pointer' : 'default',
        }}
      >
        <title>{hint}</title>
        {radarAxisLabel(code)}
      </text>
    </g>
  )
}

/** Тултип: код + полное название шкалы и значения слоёв, в цветах темы */
function RadarTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ name?: unknown; value?: unknown; color?: string; payload?: RadarPoint }>
}) {
  const t = useTranslations('radar')
  const sections = useTranslations('profileSections')
  const locale = useLocale()
  const point = payload?.[0]?.payload
  if (!active || !point) {
    return null
  }

  return (
    <Box
      bg="bg.panel"
      color="fg"
      borderWidth="1px"
      borderColor="border"
      borderRadius="lg"
      boxShadow="lg"
      px={3}
      py={2}
      maxW="260px"
      fontSize="sm"
    >
      <HStack gap={2} align="baseline" mb={1}>
        <Text fontFamily="mono" fontWeight="bold" fontSize="xs" color="fg.muted">
          {point.code}
        </Text>
        <Text fontWeight="semibold" lineHeight="short">
          {point.name}
        </Text>
      </HStack>
      {point.clinical && (
        <Text fontSize="xs" color="fg.muted" mb={1}>
          {point.clinical}
        </Text>
      )}
      {payload?.map((entry) => (
        <HStack key={String(entry.name)} gap={2} fontSize="xs">
          <Box w={2.5} h={2.5} borderRadius="full" flexShrink={0} style={{ background: entry.color }} />
          <Text color="fg.muted" flex="1">
            {String(entry.name)}
          </Text>
          <Text fontWeight="semibold">
            {typeof entry.value === 'number' && Number.isFinite(entry.value)
              ? formatProfilePercent(entry.value, locale)
              : sections('noData')}
          </Text>
        </HStack>
      ))}
      {point.lowConfidence && (
        <Text fontSize="xs" color="fg.subtle" mt={1}>
          {t('lowConfidence')}
        </Text>
      )}
    </Box>
  )
}

/** Строка расшифровки: код → название → балл (и средний балл слоя сравнения) */
function LegendRow({ point: p, hasComparison }: { point: RadarPoint; hasComparison: boolean }) {
  const t = useTranslations('profileSections')
  const locale = useLocale()
  const showCoverage = p.answered !== undefined
  return (
    <HStack
      asChild
      gap={2}
      fontSize="sm"
      py={showCoverage ? 2 : 0.5}
      align="baseline"
      flexWrap={showCoverage ? 'wrap' : undefined}
      opacity={p.lowConfidence && !showCoverage ? 0.7 : 1}
      minW={0}
      breakInside="avoid"
    >
      <li data-radar-scale={p.code}>
        <Text fontFamily="mono" fontWeight="bold" fontSize="xs" w="2.5rem" flexShrink={0}>
          {p.code}
        </Text>
        <Text
          flex="1"
          minW={showCoverage ? '7rem' : 0}
          truncate={!showCoverage}
          overflowWrap="anywhere"
          title={showCoverage ? undefined : p.clinical ? `${p.name} (${p.clinical})` : p.name}
        >
          {p.name}
          {p.clinical && (
            <Box asChild color="fg.muted">
              <span>{` (${p.clinical})`}</span>
            </Box>
          )}
        </Text>
        <Text fontWeight={(p.value ?? 0) >= HIGH_SCORE ? 'bold' : 'normal'} flexShrink={0}>
          {p.value === null ? t('noData') : formatProfilePercent(p.value, locale)}
        </Text>
        {hasComparison && (
          <Text color="fg.muted" fontSize="xs" flexShrink={0} w="2.75rem" textAlign="end">
            ⌀ {typeof p.comparison === 'number' ? Math.round(p.comparison) : '—'}
          </Text>
        )}
        {showCoverage && (
          <Text w="full" color="fg.muted" fontSize="xs">
            {t('answered', { count: p.answered ?? t('unknown') })}
          </Text>
        )}
      </li>
    </HStack>
  )
}

/** Группа расшифровки с подзаголовком; `columns` — две колонки на экране от `sm` */
function LegendGroup({
  title,
  points,
  hasComparison,
  columns = false,
}: {
  title: string
  points: RadarPoint[]
  hasComparison: boolean
  columns?: boolean
}) {
  return (
    <Box>
      <Text
        fontSize="xs"
        fontWeight="semibold"
        color="fg.muted"
        textTransform="uppercase"
        letterSpacing="0.06em"
        mb={1}
      >
        {title}
      </Text>
      {
        /* Многоколоночная раскладка, а не сетка: сетка шла бы по строкам (1-й слева, 2-й справа),
          а ранжированный список читается столбцом */
      }
      <Box asChild listStyle="none" columnCount={columns ? { base: 1, sm: 2 } : 1} columnGap={6}>
        <ul role="list">
          {points.map((p) => <LegendRow key={p.code} point={p} hasComparison={hasComparison} />)}
        </ul>
      </Box>
    </Box>
  )
}

/**
 * Расшифровка кодов под диаграммой (свёрнута по умолчанию). На телефоне тултип по тапу
 * неточен — список «код → название → балл» даёт тот же ответ без прицеливания в ось.
 * Шкалы отсортированы по баллу; «Состояния» (BAR/DPR) и черты с малым числом ответов
 * вынесены отдельными списками — приблизительные оценки не стоят в одном ряду с надёжными.
 */
function RadarLegend({
  points,
  hasComparison,
  showCoverage,
}: {
  points: RadarPoint[]
  hasComparison: boolean
  showCoverage: boolean
}) {
  const t = useTranslations('radar')
  const { traits, uncertain, states } = useMemo(() => groupLegendPoints(points), [points])

  return (
    <Collapsible.Root mt={3}>
      <Collapsible.Trigger asChild>
        <HStack
          asChild
          mx="auto"
          gap={1.5}
          px={3}
          py={1.5}
          borderRadius="md"
          fontSize="sm"
          color="fg.muted"
          cursor="pointer"
          _hover={{ color: 'fg', bg: 'bg.muted' }}
          css={{ '&[data-state=open] svg': { transform: 'rotate(180deg)' } }}
        >
          <button type="button">
            {t(showCoverage ? 'scaleList' : 'abbreviations')}
            <LuChevronDown />
          </button>
        </HStack>
      </Collapsible.Trigger>
      <Collapsible.Content>
        <VStack align="stretch" gap={4} mt={2} px={1} textAlign="start">
          {/* Черты: по убыванию, две колонки заполняются сверху вниз — самые выраженные вверху слева */}
          {traits.length > 0 && (
            <LegendGroup title={t('traits')} points={traits} hasComparison={hasComparison} columns />
          )}
          {/* Шкалы с малым числом ответов — отдельно: их баллы приблизительные и в общем ряду вводили бы в заблуждение */}
          {uncertain.length > 0 && (
            <LegendGroup title={t('lowConfidence')} points={uncertain} hasComparison={hasComparison} columns />
          )}
          {states.length > 0 && <LegendGroup title={t('states')} points={states} hasComparison={hasComparison} />}
        </VStack>
      </Collapsible.Content>
    </Collapsible.Root>
  )
}

export function PersonalityRadarChart({
  data,
  title,
  color,
  comparisonData,
  comparisonColor = 'gray.400',
  comparisonTitle,
  confidence,
  onScaleSelect,
  showCoverage = false,
  showSectors = true,
  selectedCode,
  children,
}: PersonalityRadarChartProps) {
  const showClinical = useShowClinicalNames()
  const { container, compact } = useChartWidth()
  const t = useTranslations('radar')

  // Резолвим токены для SVG-обводок/заливок
  const [seriesColor, comparisonSeriesColor, border] = useToken('colors', [
    color,
    comparisonColor,
    'border',
  ])
  const resolvedColor = showCoverage ? 'var(--hz-self)' : seriesColor
  const resolvedComparisonColor = showCoverage ? 'var(--hz-peer)' : comparisonSeriesColor
  const resolvedBorder = showCoverage ? 'var(--hz-rule)' : border

  // useMemo обязателен: recharts перезапускает анимацию построения на каждый новый массив
  // данных, и без мемоизации раскрытие расшифровки схлопывало диаграмму в точку и
  // заново «выращивало» её
  const { points, sectors, sectorsByFirstCode } = useMemo(() => {
    const comparisonByCode = new Map(comparisonData?.map((point) => [point.type, point.value]))
    const groups = groupRadarAxes(data, (point) => point.type)
    const points = groups.flatMap(({ points }) =>
      points.map((d): RadarPoint => {
        const conf = confidence?.[d.type]
          ?? (typeof d.answered === 'number' ? confidenceFromCount(d.answered) : undefined)
        return {
          code: d.type,
          name: d.label,
          clinical: showClinical ? d.clinicalLabel : undefined,
          value: d.value,
          answered: d.answered,
          ...(comparisonData ? { comparison: comparisonByCode.get(d.type) ?? null } : {}),
          lowConfidence: conf === 'insufficient' || conf === 'low',
        }
      })
    )
    const sectors = showSectors
      ? groups.map(({ title, points }) => ({ title, points: points.map(({ type }) => type) }))
      : []
    const sectorsByFirstCode = new Map(sectors.length < 2 ? [] : sectors.map((sector) => [sector.points[0], sector]))
    return { points, sectors, sectorsByFirstCode }
  }, [data, comparisonData, confidence, showClinical, showSectors])
  const pointsByCode = useMemo(() => new Map(points.map((p) => [p.code, p])), [points])
  const hasLowConfidence = points.some((p) => p.lowConfidence)

  // Короткие подписи-коды освобождают место: радиус больше, чем при полных названиях
  const outerRadius = compact ? '72%' : '76%'

  return (
    <Box w="100%">
      {!selectedCode && (
        <Heading size="md" mb={2} textAlign="center" srOnly={!!onScaleSelect}>
          {title}
        </Heading>
      )}
      <Box
        w="100%"
        aspectRatio="1 / 1"
        className="result-drawing"
        ref={container}
        maxW={onScaleSelect ? '460px' : '560px'}
        mx="auto"
        css={{ '& .radar-scale-link:hover, & .radar-scale-link:focus-visible': { textDecoration: 'underline' } }}
      >
        <ResponsiveContainer width="100%" height="100%">
          {
            /* accessibilityLayer: фокус Tab на диаграмме, стрелки переключают оси и открывают тултип.
              В recharts 3 это умолчание, флаг стоит явно — чтобы смена умолчания не прошла тихо */
          }
          <RadarChart data={points} cx="50%" cy="50%" outerRadius={outerRadius} accessibilityLayer>
            <PolarGrid stroke={resolvedBorder} gridType="circle" />
            {(onScaleSelect || showCoverage) && (
              <PolarRadiusAxis domain={[0, 100]} allowDataOverflow tick={false} axisLine={false} />
            )}
            <PolarAngleAxis
              dataKey="code"
              tick={(props: Record<string, unknown>) => (
                <AxisTick
                  {...props}
                  points={pointsByCode}
                  sectorsByFirstCode={sectorsByFirstCode}
                  isMobile={compact}
                  onScaleSelect={onScaleSelect}
                  selectedCode={selectedCode}
                />
              )}
            />
            <Tooltip
              filterNull={false}
              content={({ active, payload }) => (
                <RadarTooltip
                  active={active}
                  payload={payload as ReadonlyArray<
                    { name?: unknown; value?: unknown; color?: string; payload?: RadarPoint }
                  >}
                />
              )}
              cursor={{ stroke: resolvedBorder }}
            />
            {comparisonData && (
              <Radar
                name={comparisonTitle ?? ''}
                dataKey="comparison"
                stroke={resolvedComparisonColor}
                fill={resolvedComparisonColor}
                fillOpacity={0.15}
                strokeWidth={2}
                strokeDasharray="5 4"
                isAnimationActive={false}
                dot={({ cx, cy }) =>
                  Number.isFinite(cx) && Number.isFinite(cy)
                    ? (
                      <rect
                        x={-3}
                        y={-3}
                        width={6}
                        height={6}
                        transform={`translate(${cx} ${cy}) rotate(45)`}
                        fill={resolvedComparisonColor}
                      />
                    )
                    : <g />}
              />
            )}
            <Radar
              name={title}
              dataKey="value"
              stroke={resolvedColor}
              fill={resolvedColor}
              fillOpacity={0.35}
              strokeWidth={2}
              dot={{ r: 3, fillOpacity: 1 }}
              // Углы осей в истории меняются вместе с набором шкал, а Recharts сопоставляет точки по индексу.
              isAnimationActive={false}
            />
          </RadarChart>
        </ResponsiveContainer>
      </Box>
      {children}
      <RadarSectorLegend sectors={sectors} />
      {/* Легенда: слои и пометка достоверности */}
      <HStack justify="center" mt={1} gap={4} flexWrap="wrap" fontSize="xs" color="fg.muted">
        {comparisonData && !selectedCode && (
          <>
            <HStack gap={1.5}>
              <Box w={3} h={0.5} style={{ background: resolvedColor }} />
              <Text>{title}</Text>
            </HStack>
            <HStack gap={1.5}>
              <Box w={3} borderTopWidth="2px" borderStyle="dashed" style={{ borderColor: resolvedComparisonColor }} />
              <Text>{comparisonTitle}</Text>
            </HStack>
          </>
        )}
        <Text color="fg.subtle" textAlign="center">
          {t('legendBold')}
          {hasLowConfidence && t('legendFaded')}
        </Text>
      </HStack>
      <RadarLegend points={points} hasComparison={!!comparisonData} showCoverage={showCoverage} />
    </Box>
  )
}
