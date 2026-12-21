'use client'

import { useRef, useState, useSyncExternalStore } from 'react'
import { LuBookOpen, LuChevronDown } from 'react-icons/lu'
import './result-intro.css'

const topics = {
  ru: [
    {
      title: 'Характер в жизни',
      text:
        'Характер — привычные способы реагировать. Одна и та же черта может помогать и мешать. Например, самостоятельность помогает сосредоточиться в одиночестве, а близкому человеку бывает трудно понять, когда вы хотите пообщаться.',
      tip: 'Нажмите на название черты. Вспомните один случай, когда она помогла, и один, когда вы поступили иначе.',
      href: '#situations',
      link: 'Посмотреть ситуации',
    },
    {
      title: 'Радар и триады',
      text:
        'Каждый луч радара — отдельная шкала. Чем дальше точка от центра, тем сильнее эта особенность проявилась в ответах. 70% — балл по шкале. По нему нельзя судить о вероятности диагноза или о месте среди других людей.',
      tip:
        'Нажмите на код шкалы, чтобы увидеть её смысл и число ответов. В центре — 0%. Разрыв означает, что данных нет. Светлая и тёмная триады объединяют по три черты взаимодействия с людьми. Их удобно сравнивать по отдельным лучам, без общей оценки «хорошо» или «плохо».',
      href: '#quiz-result-radar',
      link: 'Разобрать свой график',
    },
    {
      title: 'Другие шкалы',
      text:
        'Раздел нейроотличий помогает заметить особенности внимания, активности и общения. Шкалы настроения описывают состояние в разные периоды. Другие шкалы касаются, например, распознавания эмоций, прямоты и близких отношений.',
      tip:
        'Посмотрите на сочетания. Можно любить тишину и временами очень хотеть разговора. В «Инструкции ко мне» найдите фразу, которая поможет объяснить это близкому человеку, и перепишите её своими словами.',
      href: '#my-instruction',
      link: 'Перейти к инструкции',
    },
    {
      title: 'Зачем ещё вопросы?',
      guestTitle: 'Зачем продолжать и как сохранить?',
      text:
        'За один раз вы отвечаете лишь на часть вопросов. В следующей порции встретятся другие ситуации. Чем меньше ответов у шкалы, тем сильнее один новый ответ может изменить её балл.',
      tip:
        'Начать можно уже сейчас. Предварительные описания сверяйте со своим опытом. В профиле учитываются сохранённые порции вместе. Когда все вопросы шкалы закончились, повторять тест ради неё не нужно.',
    },
    {
      title: 'С психотерапевтом',
      text:
        'Выберите знакомую ситуацию и то, с чем вы не согласны. Например, «После ссоры я молчу, хотя хочу поговорить. Мне трудно начать. Как к этому подступиться?»',
      tip:
        'Можно показать этот фрагмент на встрече или заранее передать специалисту PDF из полного отчёта. Сначала проверьте, чем готовы поделиться. Это может сократить время на знакомство и помочь быстрее выбрать тему. Иногда это помогает сэкономить и на консультациях. Сколько встреч понадобится, заранее неизвестно. Тест не ставит диагноз.',
      href: '#full-report',
      link: 'Открыть отчёт и PDF',
    },
  ],
  en: [
    {
      title: 'Character in daily life',
      text:
        'Traits describe familiar ways of reacting. The same trait can help in one situation and get in the way in another. Independence can help you focus alone, while someone close may find it hard to tell when you want company.',
      tip: 'Select a trait. Recall a time when it helped and another when you reacted differently.',
      href: '#situations',
      link: 'Explore situations',
    },
    {
      title: 'Radar and triads',
      text:
        'Each spoke is a scale. The farther a point is from the centre, the more the trait showed up in your answers. A score of 70% tells you neither the likelihood of a diagnosis nor how you rank among other people.',
      tip:
        'Select a scale code to see its meaning and answer count. The centre means 0%. A gap means no data. The light and dark triads each group three ways of relating to people. Read each spoke separately, without assigning an overall moral rating.',
      href: '#quiz-result-radar',
      link: 'Explore my chart',
    },
    {
      title: 'Other scales',
      text:
        'Neurodivergence scales explore attention, activity and communication. Mood scales refer to different periods. Other scales cover recognising emotions, speaking directly and relating to someone close.',
      tip:
        'Look at traits together. You might enjoy solitude and sometimes crave conversation. Find a phrase in your guide that could explain this to someone close and put it in your own words.',
      href: '#my-instruction',
      link: 'Explore my guide',
    },
    {
      title: 'Why take another round?',
      guestTitle: 'Why continue and how do I save?',
      text:
        'One round covers only some of the questions. The next explores other situations. With fewer answers on a scale, one new answer can change the score more.',
      tip:
        'Start now and check preliminary ideas against your experience. Your profile combines saved rounds. Once you have answered every question on a scale, you can stop taking rounds for that scale.',
    },
    {
      title: 'Preparing for therapy',
      text:
        'Pick a situation you recognise and a point you disagree with. You might say “After an argument I go quiet even though I want to talk. How could I start that conversation?”',
      tip:
        'Show that passage in the session or share the full PDF in advance after checking what you feel comfortable sharing. It may save time on introductions and help you choose a starting point. This may also reduce costs, though the number of sessions needed varies. This test cannot diagnose you.',
      href: '#full-report',
      link: 'View report and PDF',
    },
  ],
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

function autoOpen(key: string) {
  try {
    return localStorage.getItem(key) !== 'hidden'
  } catch {
    return true
  }
}

export function ResultIntro({ lang, owner, guest }: { lang: 'ru' | 'en'; owner?: string | null; guest: boolean }) {
  const ru = lang === 'ru'
  const title = ru ? 'Как читать результаты' : 'How to read your results'
  const storageKey = 'archetest:result-intro:' + (guest ? 'guest' : 'user:' + owner)
  const preference = useSyncExternalStore(subscribe, () => autoOpen(storageKey), () => false)
  const [manual, setOpen] = useState<boolean>()
  const open = manual ?? preference
  const toggle = useRef<HTMLButtonElement>(null)

  function dismiss() {
    try {
      localStorage.setItem(storageKey, 'hidden')
    } catch { /* Без хранилища скрываем до закрытия страницы. */ }
    setOpen(false)
    toggle.current?.focus()
  }

  return (
    <aside className="result-intro" data-print-hide="" aria-label={title}>
      <div className={open ? 'hz-panel' : undefined}>
        <button type="button" ref={toggle} aria-expanded={open} className="hz-link" onClick={() => setOpen(!open)}>
          <LuBookOpen aria-hidden /> {title} <LuChevronDown aria-hidden />
        </button>
        {open && (
          <>
            <p className="hz-copy">
              {ru
                ? 'Выберите знакомую черту. В «Ситуациях» найдите один шаг, который хочется попробовать.'
                : 'Pick a trait you recognise. Look in Situations for one step you want to try.'}
            </p>
            <div className="intro-topics">
              {topics[lang].map(({ title, text, tip, href, link, guestTitle }) => (
                <details name="result-intro" key={title}>
                  <summary>
                    {guest && guestTitle ? guestTitle : title}
                    <LuChevronDown aria-hidden />
                  </summary>
                  <p>{text}</p>
                  <p>{tip}</p>
                  {guest && guestTitle && (
                    <p>
                      {ru
                        ? 'Войдите или зарегистрируйтесь по кнопке «Войти и сохранить» в начале страницы. Тогда результат останется в истории, и вы сможете продолжить на другом устройстве и отслеживать изменения.'
                        : 'Sign in or register with “Sign in and save” to keep this result in your history, continue on another device and track changes.'}
                    </p>
                  )}
                  {href && <a className="hz-link" href={href}>{link}</a>}
                </details>
              ))}
            </div>
            <button type="button" className="hz-link" onClick={dismiss}>
              {ru ? 'Больше не показывать' : 'Don’t show again'}
            </button>
          </>
        )}
      </div>
    </aside>
  )
}
