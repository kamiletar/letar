'use client'

import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { LuArrowDown, LuArrowUp } from 'react-icons/lu'
import { HorizonCover } from '../_components/horizon-cover'
import { getScaleName } from '../_data/personality-types'
import { formatProfilePercent } from '../_lib/profile-sections'
import { MediationGuide } from './mediation-guide'
import type { Point } from './model'
import { axes } from './overlay'
import { analyseTeam, type TeamMember } from './team-analysis'
import { TeamCharts, TeamMarker } from './team-charts'
import { TeamMatrix, type TeamPair } from './team-matrix'
import { TeamObservations } from './team-observations'
import { teamPractices } from './team-practices'
import { TeamWorkshop } from './team-workshop'
import { useCopy } from './ui'

function jump(el: HTMLElement | null) {
  el?.focus({ preventScroll: true })
  el?.scrollIntoView({ block: 'start' })
}
const triads = axes('both')

export function TeamReport({ members, back, save, scenario }: {
  members: TeamMember[]
  back: ReactNode
  save: ReactNode
  scenario?: ReactNode
}) {
  const { tr, lang } = useCopy()
  const { contributions, patterns, pairs } = useMemo(() => analyseTeam(members, lang), [members, lang])
  const practices = useMemo(() => teamPractices(patterns, lang), [patterns, lang])
  const [observation, setObservation] = useState<Point['code']>()
  // После сверки доступа разбор и графики должны опираться только на свежие профили.
  const [selection, setSelection] = useState<{ left: string; right: string }>()
  const pair = pairs.find(({ left, right }) => left.id === selection?.left && right.id === selection.right)
  const [compare, setCompare] = useState(false)
  const chartPair = compare ? pair : undefined
  const [axis, select] = useState<Point['code']>(
    patterns[0]?.code ?? contributions[0]?.point.code ?? members.find((m) => m.scores.length)?.scores[0].code
      ?? 'HUM',
  )
  const origin = useRef<HTMLButtonElement | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])
  const name = (member: TeamMember) => (
    <span className="team-name" key={member.id}>
      <TeamMarker index={members.indexOf(member)} />
      <bdi>{member.name}</bdi>
    </span>
  )
  const go = (id: string, label: string, primary = false) => (
    <button
      type="button"
      className={primary ? 'hz-button' : 'hz-link'}
      onClick={(e) => {
        origin.current = e.currentTarget
        if (id === 'team-charts') { setCompare(false) }
        requestAnimationFrame(() => jump(document.getElementById(id)))
      }}
    >
      {label}
      <LuArrowDown aria-hidden />
    </button>
  )
  function choosePair(chosen?: TeamPair) {
    setSelection(chosen && { left: chosen.left.id, right: chosen.right.id })
    setCompare(false)
    if (chosen) { requestAnimationFrame(() => jump(document.getElementById('team-pair-detail'))) }
  }
  function showCharts(button: HTMLButtonElement, point: Point, onlyPair: boolean, target: string) {
    origin.current = button
    setCompare(onlyPair)
    select(point.code)
    requestAnimationFrame(() => jump(document.getElementById(target)))
  }
  function basis(point: Point, others?: Point[], onlyPair = false) {
    const isTriad = triads.includes(point.code)
    const label = getScaleName(
      point.code,
      isTriad ? { audience: 'construct', triadAlias: true } : { audience: 'user' },
      lang === 'ru',
    )
    return (
      <button
        key={point.code}
        className="hz-link team-basis"
        type="button"
        onClick={(e) => showCharts(e.currentTarget, point, onlyPair, isTriad ? 'team-triads' : 'team-charts')}
      >
        {label} · {(others ?? [point]).map((p) => formatProfilePercent(p.score, lang)).join(' / ')}
        <LuArrowDown aria-hidden />
      </button>
    )
  }
  const graphs = tr('Радар и триады', 'Radar and triads')
  const pairTitle = tr('Как договориться в парах', 'Working in pairs')
  const hasData = members.some((m) => m.scores.length)
  const distinct = contributions.filter((item, index) =>
    contributions.findIndex((c) => c.point.code === item.point.code) === index
  )
  if (scenario) {
    return (
      <article className="team-report">
        <div className="hz-row">{save}</div>
        {scenario}
      </article>
    )
  }
  return (
    <article className="team-report">
      <div className="hz-row pair-toolbar" data-horizon="auto">
        {back}
        {hasData && go('team-charts', graphs)}
      </div>
      <HorizonCover
        variant="pair"
        headingRef={heading}
        eyebrow={tr('Участников в команде', 'Team members') + ' · ' + members.length}
        title={
          <>
            {tr('Как работать', 'Working')} <em>{tr('вместе', 'together')}</em>
          </>
        }
        compactTitle
        intro={patterns[0]?.plus ?? (contributions.length || pairs.length
          ? tr(
            'Посмотрите, как можно разделить работу и где стоит заранее договориться.',
            'See how to share the work and where it helps to agree in advance.',
          )
          : tr(
            'Пока мало данных для совместных рекомендаций. Разбор обновится по результатам основного теста.',
            'There is little evidence for advice yet. The report updates with main test results.',
          ))}
      >
        {(patterns.length > 0 || contributions.length > 0) && go('team-story', tr('К разбору', 'Read report'), true)}
        {practices.length > 0 && go('team-practices', tr('К действиям', 'What to try'))}
        {pairs.length > 0 && go('team-pairs', tr('По парам', 'In pairs'))}
      </HorizonCover>
      <div className="team-roster">
        <div className="team-byline">{members.map(name)}</div>
        <div className="hz-row">{save}</div>
        <p className="hz-note">
          {tr(
            'Этот разбор видите только вы. Он не открывает участникам профили друг друга.',
            'Only you see this report. Team members do not gain access to each other’s profiles.',
          )}
        </p>
      </div>
      <section className="team-section" id="team-story" tabIndex={-1}>
        <TeamObservations
          members={members}
          patterns={patterns}
          choice={observation}
          choose={setObservation}
          onChart={showCharts}
        />
        {practices.length > 0 && (
          <TeamWorkshop
            practices={practices}
            onBasis={(pattern) => {
              setObservation(pattern.code)
              requestAnimationFrame(() => jump(document.getElementById('team-story')))
            }}
            onPairs={pairs.length ? () => jump(document.getElementById('team-pairs')) : undefined}
          />
        )}
        {contributions.length > 0 && (
          <div className="team-actions" data-horizon="chapter">
            <h2 className="hz-chapter">{tr('Что может сделать каждый', 'What each of you can do')}</h2>
            <p className="hz-note">
              {tr(
                'Возможный вклад и пример фразы. Распределение задач остаётся за вами.',
                'Here are possible contributions and sample phrases. You decide how to share the work.',
              )}
            </p>
            <div className="team-columns">
              {distinct.map(({ point, title, action, phrase }) => {
                const group = contributions.filter((c) => c.point.code === point.code)
                return (
                  <div className="team-contribution" key={point.code}>
                    <div className="team-byline">{group.map((c) => name(c.member))}</div>
                    <h3 className="hz-title">{title}</h3>
                    <p className="hz-copy">{action}</p>
                    <p className="hz-quote">{lang === 'ru' ? '«' + phrase + '»' : '“' + phrase + '”'}</p>
                    {basis(point, group.map((c) => c.point))}
                  </div>
                )
              })}
            </div>
          </div>
        )}
        {contributions.length < members.length && hasData && (
          <p className="hz-note">
            {tr(
              'Для некоторых участников пока недостаточно оснований, чтобы предложить отдельный шаг.',
              'Some profiles do not yet support an individual suggestion.',
            )}
          </p>
        )}
      </section>
      {pairs.length > 0 && (
        <section id="team-pairs" className="team-section" tabIndex={-1}>
          <h2 className="hz-chapter">{pairTitle}</h2>
          <p className="hz-note">
            {tr(
              'Выберите пару, чтобы разобрать рабочую ситуацию и увидеть, что может сделать каждый. Это предположение по открытым шкалам.',
              'Pick a pair to explore a work situation and a step each person could take. This is a hypothesis based on shared scores.',
            )}
          </p>
          <TeamMatrix members={members} pairs={pairs} selected={pair} onSelect={choosePair} />
          {pair && (
            <article
              className="team-pair"
              id="team-pair-detail"
              data-horizon="chapter"
              tabIndex={-1}
              aria-labelledby="team-pair-title"
            >
              <div className="team-byline">{name(pair.left)}{name(pair.right)}</div>
              <h3 id="team-pair-title" className="hz-title">{pair.insight.title}</h3>
              <div className="hz-spread">
                <div>
                  <h4>{tr('В чём сила', 'Strength')}</h4>
                  <p>{pair.insight.plus}</p>
                </div>
                <div>
                  <h4>{tr('Где возможна трудность', 'Possible tension')}</h4>
                  <p>{pair.insight.risk}</p>
                </div>
              </div>
              <div className="hz-spread">
                <div>
                  {name(pair.left)}
                  <p>{pair.insight.mine}</p>
                  <div className="hz-row">
                    {basis(pair.insight.left, undefined, true)}
                    {pair.insight.extraLeft && basis(pair.insight.extraLeft, undefined, true)}
                  </div>
                </div>
                <div>
                  {name(pair.right)}
                  <p>{pair.insight.theirs}</p>
                  <div className="hz-row">
                    {basis(pair.insight.right, undefined, true)}
                    {pair.insight.extraRight && basis(pair.insight.extraRight, undefined, true)}
                  </div>
                </div>
              </div>
              <MediationGuide insight={pair.insight} />
              <div className="hz-row team-pair-actions">
                <button
                  className="hz-button"
                  type="button"
                  onClick={(event) => showCharts(event.currentTarget, pair.insight.left, true, 'team-charts')}
                >
                  {tr('Сравнить на графиках', 'Compare on charts')}
                  <LuArrowDown aria-hidden />
                </button>
                <button
                  className="hz-link"
                  type="button"
                  onClick={() => jump(document.querySelector('.team-match[aria-pressed=true]'))}
                >
                  <LuArrowUp aria-hidden />
                  {tr('Выбрать другую пару', 'Choose another pair')}
                </button>
              </div>
            </article>
          )}
        </section>
      )}
      {hasData && (
        <section id="team-charts" className="team-section" tabIndex={-1}>
          <h2 className="hz-chapter">{graphs}</h2>
          {chartPair && (
            <button
              type="button"
              className="hz-chip"
              onClick={() => {
                setCompare(false)
                jump(document.getElementById('team-charts'))
              }}
            >
              {tr('Вся команда', 'Whole team')}
            </button>
          )}
          <TeamCharts
            key={chartPair ? 'pair' : 'all'}
            members={members}
            pair={chartPair}
            selected={axis}
            onSelect={select}
          />
          <button
            className="hz-link"
            type="button"
            onClick={() => jump(origin.current?.isConnected ? origin.current : heading.current)}
          >
            <LuArrowUp aria-hidden />
            {tr('К разбору', 'Back to report')}
          </button>
        </section>
      )}
    </article>
  )
}
