import './lead-report.css'

import { useState } from 'react'
import { LuArrowDown } from 'react-icons/lu'
import { getScaleName, HEXAGRAM_SCALE_CODES } from '../_data/personality-types'
import { formatProfilePercent } from '../_lib/profile-sections'
import { analyseLeadership, type LeadershipRole } from './lead-analysis'
import type { LeadVoice } from './lead-scenarios'
import type { Point } from './model'
import { useCopy } from './ui'

function Voice({ role, who, host, point, voice }: {
  role: LeadershipRole
  who: string
  host: boolean
  point: Point
  voice: LeadVoice
}) {
  const { tr, lang } = useCopy()
  const language = lang === 'ru' ? 0 : 1
  const isTriad = HEXAGRAM_SCALE_CODES.includes(point.code)

  return (
    <div className="lead-voice pair-stack" data-testid={`lead-${role}`}>
      <div>
        <h4 className={`hz-series ${host ? 'hz-self' : 'hz-peer'}`}>{who}</h4>
        <p className="hz-note">{role === 'manager' ? tr('Руководитель', 'Manager') : tr('Сотрудник', 'Employee')}</p>
      </div>
      <dl className="lead-facts">
        <div>
          <dt>{tr('На чём основано', 'Profile evidence')}</dt>
          <dd className="hz-note">
            {isTriad ? tr('Радар и триады', 'Radar and triads') : tr('Радар', 'Radar')} ·{' '}
            {getScaleName(point.code, { audience: 'user' }, lang === 'ru')} · {point.code}{' '}
            {formatProfilePercent(point.score, lang)}
          </dd>
          <dd>{voice.why[language]}</dd>
        </div>
        <div>
          <dt>{tr('Что помогает', 'What helps')}</dt>
          <dd>{voice.plus[language]}</dd>
        </div>
        <div>
          <dt>{tr('Где можно застрять', 'Where things may stall')}</dt>
          <dd>{voice.risk[language]}</dd>
        </div>
        <div>
          <dt>{tr('Первый шаг', 'First step')}</dt>
          <dd>{voice.step[language]}</dd>
        </div>
      </dl>
      <div>
        <p className="hz-note">{tr('Можно сказать так', 'You could say')}</p>
        <blockquote className="hz-quote">{tr('«', '“')}{voice.phrase[language]}{tr('»', '”')}</blockquote>
      </div>
    </div>
  )
}

export function LeadReport({ mine, other, name, host, onCharts }: {
  mine: Point[]
  other: Point[]
  name: string
  host: boolean
  onCharts?: () => void
}) {
  const { tr, lang } = useCopy()
  const [role, setRole] = useState<LeadershipRole>('manager')
  const [topic, setTopic] = useState('')
  const scenes = analyseLeadership(mine, other, role)
  const active = scenes.find(({ scene }) => scene.id === topic) ?? scenes[0]
  const direction = active && (active.forward ? active.scene.forward : active.scene.reverse)
  const language = lang === 'ru' ? 0 : 1
  const you = tr('Вы', 'You')
  const youManage = role === 'manager'
  const labels = {
    updates: tr('Статус и фокус', 'Updates and focus'),
    tasks: tr('Постановка задач', 'Setting tasks'),
    feedback: tr('Обратная связь', 'Feedback'),
  }

  return (
    <section id="lead-pair" className="lead-report pair-stack" aria-labelledby="lead-title" tabIndex={-1}>
      <h2 id="lead-title" className="hz-title">{tr('Руководитель и сотрудник', 'Manager and employee')}</h2>
      <div className="hz-row" role="group" aria-label={tr('Ваша перспектива', 'Your perspective')}>
        <button type="button" className="hz-chip" aria-pressed={youManage} onClick={() => setRole('manager')}>
          {tr('Я руковожу', 'I manage')}
        </button>
        <button type="button" className="hz-chip" aria-pressed={!youManage} onClick={() => setRole('employee')}>
          {tr('Мной руководят', 'I’m managed')}
        </button>
      </div>
      <p className="hz-note">
        {tr('Перспектива меняется только в этом просмотре.', 'Your perspective only changes in this view.')}
      </p>
      {active && direction
        ? (
          <>
            {scenes.length > 1 && (
              <div className="hz-row" role="group" aria-label={tr('Рабочая ситуация', 'Work situation')}>
                {scenes.map(({ scene }) => (
                  <button
                    key={scene.id}
                    type="button"
                    className="hz-chip"
                    aria-pressed={scene.id === active.scene.id}
                    onClick={() => setTopic(scene.id)}
                  >
                    {labels[scene.id]}
                  </button>
                ))}
              </div>
            )}
            <h3 className="hz-title" aria-live="polite">{active.scene.title[language]}</h3>
            <p className="hz-note">
              {tr(
                'В основе сценария только открытые шкалы с достаточным покрытием у обоих. Проверьте предположение на конкретной задаче.',
                'This scenario uses only shared scales with enough answers from both people. Try the suggestion on a specific task.',
              )}
            </p>
            <div className="lead-practice pair-stack" data-horizon="chapter">
              <div className="lead-voices">
                <Voice
                  role="manager"
                  who={youManage ? you : name}
                  host={host === youManage}
                  point={active.manager}
                  voice={direction.manager}
                />
                <Voice
                  role="employee"
                  who={youManage ? name : you}
                  host={host !== youManage}
                  point={active.employee}
                  voice={direction.employee}
                />
              </div>
              <div className="lead-agreement" data-testid="lead-agreement">
                <h4 className="hz-title">{tr('О чём договориться', 'What to agree on')}</h4>
                <p className="hz-copy">{direction.agreement[language]}</p>
              </div>
            </div>
            {onCharts && (
              <button type="button" className="hz-link lead-to-charts" onClick={onCharts}>
                {tr('К графикам профилей', 'Go to profile charts')} <LuArrowDown aria-hidden />
              </button>
            )}
          </>
        )
        : (
          <p className="hz-copy" role="status">
            {!mine.length || !other.length
              ? tr(
                'Для разбора нужны доступные результаты обоих с достаточным числом ответов.',
                'This reading needs shared results with enough answers from both people.',
              )
              : tr(
                'Открытые баллы пока не дают основания для конкретной ситуации. Сравнить отдельные шкалы можно на графиках.',
                'The shared scores do not point to a specific situation yet. You can compare individual scales in the charts.',
              )}
          </p>
        )}
    </section>
  )
}
