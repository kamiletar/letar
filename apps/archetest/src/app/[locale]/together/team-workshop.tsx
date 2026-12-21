import { useState } from 'react'
import { LuArrowUp } from 'react-icons/lu'
import type { TeamPattern } from './team-patterns'
import type { TeamPractice } from './team-practices'
import { useCopy } from './ui'

type Process = TeamPractice['id']
type Perspective = {
  id: string
  label: string
  title: string
  first: Process[]
  action: string
  phrase: string
}

function perspectives(ru: boolean): Perspective[] {
  return [
    {
      id: 'participant',
      label: ru ? 'Участник' : 'Team member',
      title: ru ? 'Свой шаг' : 'Your next step',
      first: [],
      action: ru
        ? 'Выберите один недавний эпизод. Назовите, что вы попробуете сами и какая помощь пригодилась бы.'
        : 'Pick a recent example. Say what you can try yourself and what help would be useful.',
      phrase: ru
        ? 'В прошлый раз мы поняли задачу по-разному. Я запишу, как её понял. Сверимся перед началом?'
        : 'Last time we understood the task differently. I’ll write down my take. Can we compare before we start?',
    },
    {
      id: 'lead',
      label: ru ? 'Тимлид' : 'Team lead',
      title: ru ? 'Встреча один на один' : 'One-on-one',
      first: ['feedback', 'tasks', 'conflict'],
      action: ru
        ? 'На встрече обсудите один конкретный момент. Сначала выслушайте коллегу, затем предложите изменить что-то в своей работе.'
        : 'Discuss one specific moment. Listen to your colleague first, then offer to change something in how you work.',
      phrase: ru
        ? 'Когда мы в последний раз пересмотрели задачу, что я мог объяснить яснее?'
        : 'When we last revised the task, what could I have made clearer?',
    },
    {
      id: 'architect',
      label: ru ? 'Архитектор' : 'Architect',
      title: ru ? 'Обсуждение решения' : 'Design review',
      first: ['decisions', 'release', 'meetings'],
      action: ru
        ? 'Перед обсуждением пришлите два варианта с одним примером нагрузки. Определите, какой результат проверки заставит вас пересмотреть выбор.'
        : 'Share two options and one workload example before the review. Agree which test result would make you reconsider.',
      phrase: ru
        ? 'При каких условиях второй вариант станет выгоднее? Кто сможет проверить это на примере?'
        : 'When would the second option work better? Who could test that on a real example?',
    },
    {
      id: 'product',
      label: ru ? 'Продакт' : 'Product manager',
      title: ru ? 'Смена приоритетов' : 'Changing priorities',
      first: ['tasks', 'decisions', 'release'],
      action: ru
        ? 'Назовите причину смены курса и работу, которую предлагаете отложить. Уточните у команды, кто уже зависит от прежнего срока.'
        : 'Explain why priorities changed and what you propose to pause. Find out who is relying on the original date.',
      phrase: ru
        ? 'Если берём эту задачу сегодня, что снимаем с ближайшего выпуска и кому об этом сообщим?'
        : 'If we take this on today, what comes out of the next release and who needs to know?',
    },
    {
      id: 'hr',
      label: 'HR',
      title: ru ? 'Адаптация и наставничество' : 'Onboarding and mentoring',
      first: ['feedback', 'tasks', 'meetings'],
      action: ru
        ? 'Предложите новичку и наставнику вместе разобрать первую задачу. Оставьте понятный способ задать вопрос после встречи.'
        : 'Invite the new teammate and mentor to work through the first task together. Leave a clear way to ask questions later.',
      phrase: ru
        ? 'Давайте пройдём путь от постановки до сдачи. Где пригодился бы пример готовой работы?'
        : 'Let’s walk through the task from brief to handoff. Where would a finished example help?',
    },
    {
      id: 'manager',
      label: ru ? 'Руководитель' : 'Manager',
      title: ru ? 'Между командами' : 'Between teams',
      first: ['tasks', 'release', 'decisions'],
      action: ru
        ? 'Выберите одну передачу работы между группами. Уточните, как принимающая сторона сообщит о готовности и кто поможет при задержке.'
        : 'Pick a handoff between teams. Clarify how the receiving team will signal readiness and who can help if work stalls.',
      phrase: ru
        ? 'Как мы поймём, что работу приняли и можно переключиться на следующую задачу?'
        : 'How will we know the handoff is complete and we can move on?',
    },
    {
      id: 'psychologist',
      label: ru ? 'Корпоративный психолог' : 'Workplace psychologist',
      title: ru ? 'Встреча с посредником' : 'Facilitated meeting',
      first: ['conflict', 'feedback', 'meetings'],
      action: ru
        ? 'Выберите эпизод, который все готовы обсудить. Дайте каждому описать событие и услышать версию другого. Предложите один шаг и время сверки.'
        : 'Choose an episode everyone is willing to discuss. Let each person describe the event and hear the other account. Suggest one step and a time to check in.',
      phrase: ru
        ? 'Что каждый из вас заметил в тот момент? Можно взять паузу и вернуться к разговору позже.'
        : 'What did each of you notice at the time? We can pause and return to this later.',
    },
  ]
}

interface Props {
  practices: TeamPractice[]
  onBasis: (pattern: TeamPattern) => void
  onPairs?: () => void
}

export function TeamWorkshop({ practices, onBasis, onPairs }: Props) {
  const { lang, tr } = useCopy()
  const options = perspectives(lang === 'ru')
  const [role, setRole] = useState('participant')
  const [choice, choose] = useState<Process>()
  const perspective = options.find((o) => o.id === role) ?? options[0]
  const preferred = perspective.first.map((id) => practices.find((p) => p.id === id)).find(Boolean)
  const active = practices.find((p) => p.id === choice) ?? preferred ?? practices[0]
  if (!active) { return null }
  return (
    <section className="team-workshop" id="team-practices" tabIndex={-1} aria-labelledby="team-practices-heading">
      <h2 className="hz-chapter" id="team-practices-heading">{tr('Что изменить в работе', 'What to try at work')}</h2>
      <div className="hz-spread">
        <div>
          <label className="hz-note">
            {tr('Для кого совет', 'Perspective')}
            <select
              className="hz-field"
              aria-label={tr('Для кого совет', 'Perspective')}
              value={role}
              onChange={(event) => {
                setRole(event.target.value)
                choose(undefined)
              }}
            >
              {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
          <p className="hz-note">
            {tr('Выбор видите только вы. Права доступа прежние.', 'Only you see this choice. Access stays the same.')}
          </p>
          <div aria-live="polite">
            <h3 className="hz-title">{perspective.title}</h3>
            <p className="hz-copy">{perspective.action}</p>
            <p className="hz-note">{tr('Можно сказать так', 'You could say')}</p>
            <p className="hz-quote">
              {lang === 'ru' ? '«' + perspective.phrase + '»' : '“' + perspective.phrase + '”'}
            </p>
            {role === 'psychologist' && onPairs && (
              <button type="button" className="hz-link" onClick={onPairs}>
                {tr('Выбрать пару для разбора', 'Choose a pair to explore')}
              </button>
            )}
          </div>
        </div>
        <div className="team-trial">
          <p className="hz-kicker">{tr('Попробуйте вместе', 'Try this together')}</p>
          {practices.length > 1 && (
            <div className="hz-row" role="group" aria-label={tr('Рабочие ситуации', 'Work situations')}>
              {practices.map((p) => (
                <button
                  type="button"
                  className="hz-chip"
                  key={p.id}
                  aria-pressed={active === p}
                  onClick={() => choose(p.id)}
                >
                  {p.title}
                </button>
              ))}
            </div>
          )}
          <div aria-live="polite">
            <h3 className="hz-title">{active.title}</h3>
            <p className="hz-copy">{active.action}</p>
            <h4>{tr('Как заметить пользу', 'What to look for')}</h4>
            <p className="hz-copy">{active.sign}</p>
            <h4>{tr('Когда проверить', 'When to check')}</h4>
            <p className="hz-copy">{active.check}</p>
            <button className="hz-link" type="button" onClick={() => onBasis(active.pattern)}>
              <LuArrowUp aria-hidden />
              {tr('Основание', 'Based on')} · {active.pattern.title}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
