'use client'
import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { LuArrowDown, LuMoon, LuSun } from 'react-icons/lu'
import { HorizonCover } from '../_components/horizon-cover'
import { getScaleName, STATE_CODES } from '../_data/personality-types'
import { formatProfilePercent, getProfileDefinitionKey } from '../_lib/profile-sections'
import { AuthorPerspectives } from './author-perspectives'
import { Charts } from './charts'
import { ContextPicker } from './context'
import { pitfalls, recovery } from './interaction-scenes'
import { analyse, contrast, type Insight } from './interactions'
import { LeadReport } from './lead-report'
import type { Kind, Point } from './model'
import { Duo, Voices } from './overview'
import { SituationGuides } from './situation-guides'
import { Title, useCopy } from './ui'
import { type Exchange, useInstructions } from './use-instructions'

type Profiles = { mine: Point[]; other: Point[]; name: string; host: boolean }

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

export function SharedReport(
  { kind: initialKind, topicKey, navigation, exchange, ...profiles }: Profiles & {
    kind: Kind
    exchange?: Exchange
    topicKey?: string
    navigation?: ReactNode
  },
) {
  const [kind, choose] = useState(() => {
    if (topicKey) {
      try {
        const value = localStorage.getItem(topicKey)
        if (value === 'friends' || value === 'home' || value === 'work' || value === 'family' || value === 'couple') {
          return value
        }
      } catch { /* Выбор останется до закрытия отчёта. */ }
    }
    return initialKind
  })
  const { tr, lang } = useCopy()
  const { shared, pending, busy, failed, onAgree } = useInstructions(exchange, kind)
  const defaultAdvice = !shared && !pending && !failed
  const explain = useTranslations('profileSections')
  const { mine, other, name, host } = profiles
  const insights = analyse(mine, other, kind, lang)
  const [selection, select] = useState('')
  const [guide, setGuide] = useState<{ id: string; origin: string }>()
  const [revision, resetChart] = useState(0)
  const active = insights.find((row) => insightId(row) === selection) ?? insights[0]
  const related = guide && insights.find((row) => insightId(row) === guide.id)
  const focus = related ?? active
  const chartKey = [revision, focus?.left.code, focus?.right.code, focus?.extraLeft?.code, focus?.extraRight?.code]
    .join(':')
  const show = (row: Insight) => {
    setGuide(undefined)
    resetChart((prev) => prev + 1)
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
    return point ? formatProfilePercent(point.score, lang) : tr('Нет данных', 'No data')
  }
  const hasChart = mine.length > 0 || other.length > 0
  const compatibility = tr('Как нам вместе', 'Better together')
  const you = tr('Вы', 'You')
  const and = tr('и ', 'and ')
  const duo = { host, name }
  const go = (id: string, text: string, primary = false) => (
    <button
      type="button"
      className={primary ? 'hz-button' : 'hz-link'}
      onClick={() => goTo(id)}
    >
      {text} <LuArrowDown aria-hidden />
    </button>
  )
  function situation(row: Insight) {
    return (
      <button type="button" key={insightId(row)} className="pair-situation" onClick={() => show(row)}>
        <span className="hz-note">{row.left.code} × {row.right.code} · {relation(row)}</span>
        <strong>{row.title} →</strong>
        <span>{row.plus}</span>
      </button>
    )
  }
  return (
    <article className="pair-report">
      {(navigation || hasChart) && (
        <div className="hz-row pair-toolbar" data-horizon="auto">
          {navigation}
          {hasChart && go('charts', tr('Радар и триады', 'Radar and triads'))}
        </div>
      )}
      <HorizonCover
        id="pair-title"
        variant="pair"
        eyebrow={compatibility}
        title={
          <>
            {you} <em>{and}{name}</em>
          </>
        }
        headingLabel={compatibility + ' · ' + you + ' ' + and + name}
        compactTitle={name.length > 14}
        intro={!defaultAdvice
          ? tr(
            'Сначала учитывайте то, что вы сами сказали друг другу. Баллы дают повод для разговора.',
            'Start with what you have told each other. Scores can help you explore patterns.',
          )
          : active?.example ?? tr(
            'Сравните доступные баллы двух профилей. Результаты обновятся после основного теста.',
            'Compare the available scores from both profiles. Results update after the main test.',
          )}
      >
        {go(
          'interaction',
          active ? tr('Читать разбор', 'Read the report') : tr('К сравнению', 'View comparison'),
          true,
        )}
        {(shared || (defaultAdvice && active)) && go('words', tr('Что сказать?', 'What to say?'))}
        {kind === 'work' && go('lead-pair', tr('Руководитель и сотрудник', 'Manager and employee'))}
      </HorizonCover>
      <div className="hz-divider" aria-hidden>✧</div>
      <div className={hasChart ? 'hz-spread pair-story' : 'pair-story'}>
        <section id="interaction" className="pair-stack" tabIndex={-1}>
          <ContextPicker
            kind={kind}
            choose={(next) => {
              if (kind === next) { return }
              choose(next)
              if (topicKey) {
                try {
                  localStorage.setItem(topicKey, next)
                } catch { /* Хранилище отключено. */ }
              }
              select('')
              setGuide(undefined)
              resetChart((prev) => prev + 1)
            }}
          />
          {kind === 'work' && <div>{go('lead-pair', tr('Как работать с руководителем', 'Working with a manager'))}
          </div>}
          {pending && <p className="hz-note" role="status">{tr('Проверяем доступ…', 'Checking access…')}</p>}
          {failed && (
            <p className="hz-note" role="status">
              {tr(
                'Не удалось проверить доступ. Повторим автоматически.',
                'Could not verify access. Retrying automatically.',
              )}
            </p>
          )}
          {shared && <AuthorPerspectives {...duo} kind={kind} shared={shared} busy={busy} onAgree={onAgree} />}
          <p className="hz-kicker">{tr('Глава I / Два взгляда', 'Chapter I / Two perspectives')}</p>
          {active
            ? (
              <>
                <div className="pair-stack">
                  <h2 className="hz-chapter" aria-live="polite">{active.title}</h2>
                  <p className="hz-note">{relation(active)} · {active.left.code} × {active.right.code}</p>
                  <p className="hz-copy">
                    {tr(
                      'Это возможная ситуация по результатам теста. У вас она может проявляться иначе.',
                      'This is a possible pattern based on your scores. Your experience may differ.',
                    )}
                  </p>
                  <div className="pair-source">
                    <h3>{tr('На чём основан разбор', 'Behind this suggestion')}</h3>
                    <p className={host ? 'hz-self' : 'hz-peer'}>
                      {you} · {source(active.left)}
                      {active.extraLeft && ' + ' + source(active.extraLeft)}
                    </p>
                    <p className={host ? 'hz-peer' : 'hz-self'}>
                      {name} · {source(active.right)}
                      {active.extraRight && ' + ' + source(active.extraRight)}
                    </p>
                    <button
                      type="button"
                      className="hz-link"
                      onClick={() => {
                        setGuide(undefined)
                        resetChart((prev) => prev + 1)
                        goTo('charts')
                      }}
                    >
                      {tr('Показать эти шкалы', 'Show these scales')} →
                    </button>
                    <details>
                      <summary>{tr('Что измеряют эти шкалы', 'What these scales measure')}</summary>
                      {[
                        ...new Set([
                          active.left.code,
                          active.right.code,
                          active.extraLeft?.code,
                          active.extraRight?.code,
                        ]),
                      ]
                        .map((code) =>
                          code && (
                            <p className="hz-copy" key={code}>
                              <strong>{code}</strong> · {explain(getProfileDefinitionKey(code))}
                            </p>
                          )
                        )}
                    </details>
                  </div>
                  {defaultAdvice && <Voices {...duo} first={active.mine} second={active.theirs} />}
                  <div className="pair-reason">
                    <h3>
                      <LuSun aria-hidden /> {tr('Что помогает', 'What helps')}
                    </h3>
                    <p className="hz-copy">{active.plus}</p>
                  </div>
                  <div className="pair-reason">
                    <h3>
                      <LuMoon aria-hidden /> {tr('Где можно застрять', 'Where things may stall')}
                    </h3>
                    <p className="hz-copy">{active.risk}</p>
                  </div>
                </div>
                <div className="hz-row pair-links">
                  {(defaultAdvice || shared) && go('words', tr('К практике', 'Go to practice'))}
                  {(more.length > 0 || highlights.length > 0)
                    && go('situations', tr('Другие ситуации', 'More situations'))}
                </div>
              </>
            )
            : (
              <div className="pair-stack">
                <h2 className="hz-chapter">
                  {!mine.length || !other.length
                    ? tr('Пока мало данных для парного разбора', 'Not enough evidence for a joint reading')
                    : tr('Сравнение по отдельным шкалам', 'Scale-by-scale comparison')}
                </h2>
                <p className="hz-copy">
                  {tr(
                    'Для конкретного совета нужны подходящие сочетания измеренных черт у обоих. Доступные баллы обновятся после основного теста.',
                    'Specific advice needs a matching combination of measured traits in both profiles. Scores update after the main test.',
                  )}
                </p>
                {!other.length && (
                  <p className="hz-note">
                    {tr(
                      'У собеседника пока нет результатов основного теста.',
                      'The other person has no results from the main test yet.',
                    )}
                  </p>
                )}
                <div>
                  <Link className="hz-button" href="/test">
                    {tr('Продолжить основной тест', 'Continue the main test')}
                  </Link>
                </div>
              </div>
            )}
        </section>
        {hasChart && (
          <div className="pair-stack">
            <Charts
              key={chartKey}
              {...profiles}
              insights={insights}
              focus={focus}
              onSelect={show}
              onReturn={related && guide
                ? () => {
                  goTo(guide.origin)
                  setGuide(undefined)
                }
                : undefined}
            />
            {states.length > 0 && (
              <div className="pair-states">
                <h3>{tr('Состояния могут меняться', 'States can change')}</h3>
                <p className="hz-note">
                  {tr(
                    'Эти показатели описывают отдельный период и не участвуют в подборе советов.',
                    'These scores reflect a particular period and are excluded from advice.',
                  )}
                </p>
                {states.map((code) => (
                  <p key={code}>
                    {getScaleName(code, { audience: 'user' }, lang === 'ru')} ·{' '}
                    <span className={host ? 'hz-self' : 'hz-peer'}>{you} {score(mine, code)}</span> ·{' '}
                    <span className={host ? 'hz-peer' : 'hz-self'}>{name} {score(other, code)}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {kind === 'work' && <LeadReport {...profiles} onCharts={hasChart ? () => goTo('charts') : undefined} />}
      {active && defaultAdvice && (
        <section id="words" className="pair-practice pair-stack" data-horizon="chapter" tabIndex={-1}>
          <p className="hz-kicker">{tr('Глава II / Практика', 'Chapter II / Practice')}</p>
          <h2 className="hz-chapter">{tr('Шаг навстречу', 'Meeting halfway')}</h2>
          <Duo {...duo} first={active.mine} second={active.theirs} copy />
          <SituationGuides
            key={kind}
            {...duo}
            kind={kind}
            active={active}
            insights={insights}
            onChart={(row, origin) => {
              setGuide({ id: insightId(row), origin })
              resetChart((prev) =>
                prev + 1
              )
              goTo('charts')
            }}
          />
          <div className="hz-spread pair-later">
            <div className="pair-reason">
              <h3>{tr('Попробуйте вместе', 'Try together')}</h3>
              <p className="hz-copy">{active.example}</p>
            </div>
            <div className="pair-reason">
              <h3>{tr('Что может помешать', 'What may backfire')}</h3>
              <p className="hz-copy">{pitfalls[kind][active.theme][lang === 'ru' ? 0 : 1]}</p>
              <details>
                <summary>{tr('Если не получилось', 'If that didn’t work')}</summary>
                <p className="hz-copy">{recovery[active.theme][lang === 'ru' ? 0 : 1]}</p>
              </details>
            </div>
          </div>
        </section>
      )}
      {(highlights.length > 0 || more.length > 0) && (
        <section id="situations" className="pair-stack pair-situations" tabIndex={-1}>
          <Title>{tr('Другие ситуации', 'More situations')}</Title>
          {highlights.length > 0 && (
            <div className="pair-highlights">
              {highlights.map(({ title, row }) =>
                row && (
                  <button
                    type="button"
                    className="pair-situation"
                    key={title}
                    onClick={() => show(row)}
                  >
                    <strong>{title}</strong>
                    <span>
                      {row.left.code === row.right.code && Math.abs(row.left.score - row.right.score) >= contrast
                        ? row.risk
                        : row.plus}
                    </span>
                    <span className="hz-self">{row.title} →</span>
                  </button>
                )
              )}
            </div>
          )}
          {featured.length > 0 && <div className="hz-spread">{featured.map(situation)}</div>}
          {remaining.length > 0 && (
            <details>
              <summary>{tr('Все остальные сочетания', 'All remaining combinations')} · {remaining.length}</summary>
              <div className="hz-spread">{remaining.map(situation)}</div>
            </details>
          )}
        </section>
      )}
      {defaultAdvice && reminders.length > 1 && (
        <details className="pair-reminders">
          <summary>{tr('Памятка для двоих', 'Quick guide for both of you')}</summary>
          <div className="pair-stack">
            {reminders.map((row) => (
              <div key={insightId(row)}>
                <strong>{row.title}</strong>
                <Duo {...duo} first={row.mine} second={row.theirs} />
              </div>
            ))}
          </div>
        </details>
      )}
    </article>
  )
}
