'use client'

import { useLocale } from 'next-intl'
import { getCharacterReading } from '../_data/character-readings'
import { getPersonalityType } from '../_data/personality-types'
import { practice } from '../_data/role-practice'
import { getPairQuestion, getTraitPair } from '../_data/trait-pairs'
import { topics } from '../_lib/experience-topics'
import type { Lang, PersonalBook, Role } from '../_lib/personal-book'
import { CHARACTER_CODES, formatProfilePercent } from '../_lib/profile-sections'
import { usePortraitBook } from './portrait-book'
import { RoleCard } from './role-card'
import './personal-book.css'

type Props = { model: PersonalBook }
function chapters(lang: Lang) {
  const ru = lang === 'ru'
  return [
    ...CHARACTER_CODES.map((code) => {
      const role = getPersonalityType(code)
      return { id: 'trait-' + code, label: ru ? role.archetype : role.archetypeEn }
    }),
    ...topics.map((topic) => ({ id: 'reading-' + topic.id, label: topic[lang][1] })),
    { id: 'reading-library', label: ru ? 'Моя библиотека' : 'My library' },
  ]
}

export function PageEnd({ id }: { id: string }) {
  const book = usePortraitBook()
  const ru = useLocale() === 'ru'
  if (!book) { return null }
  const done = book.done.includes(id)
  return (
    <div data-print-hide="" className="hz-row book-end">
      <button
        type="button"
        className="hz-chip"
        aria-pressed={done}
        onClick={() =>
          book.setDone((old) =>
            done
              ? old.filter((k) => k !== id)
              : [...old, id]
          )}
      >
        {done ? (ru ? 'Прочитано · Снять отметку' : 'Read · Undo') : (ru ? 'Отметить прочитанным' : 'Mark as read')}
      </button>
      <a href="#book-index" className="hz-link">{ru ? 'К оглавлению' : 'Back to contents'}</a>
    </div>
  )
}

function Contents() {
  const book = usePortraitBook()
  const lang = useLocale() === 'ru' ? 'ru' : 'en'
  const ru = lang === 'ru'
  if (!book) { return null }
  const pages = chapters(lang)
  const last = pages.find((p) => p.id === book.last)
  const resume = last && (book.done.includes(last.id) ? pages.find((p) => !book.done.includes(p.id)) : last)
  return (
    <nav id="book-index" tabIndex={-1} data-toc="" aria-label={ru ? 'Личная книга' : 'Personal book'}>
      <p className="hz-kicker">{ru ? 'Личная книга' : 'Personal book'}</p>
      {resume && (
        <a className="hz-link" data-resume="" href={'#' + resume.id}>
          {resume === last ? (ru ? 'Продолжить' : 'Resume') : (ru ? 'Дальше' : 'Next')} · {resume.label} →
        </a>
      )}
      <details className="book-fold">
        <summary>{ru ? 'Оглавление' : 'Contents'} · {book.done.length} / {pages.length}</summary>
        <p className="hz-note">
          {ru
            ? 'Вы отмечаете прочитанное сами. Закладка и отметки действуют до выхода из результата или перезагрузки.'
            : 'Mark pages as read yourself. The bookmark and marks clear when you leave or reload.'}
        </p>
        {pages.map(({ id, label }, index) => (
          <a className="synthesis-row" key={id} href={'#' + id} data-resume="">
            <span>{index + 1}. {label}</span>
            {book.done.includes(id)
              ? <small>✓ {ru ? 'Прочитано' : 'Read'}</small>
              : id === last?.id
              ? <small>{ru ? 'Открывали' : 'Visited'}</small>
              : <span aria-hidden>→</span>}
          </a>
        ))}
      </details>
      <a className="synthesis-row" href="#reading-library">
        <span>
          {ru ? 'Моя библиотека' : 'My library'}
          <small className="hz-note">
            {ru ? 'С чего начать и что читать дальше' : 'Where to start and what to read next'}
          </small>
        </span>
        <span aria-hidden>→</span>
      </a>
    </nav>
  )
}

const layers: Partial<Record<Role, [string, string]>> = {
  ASD: [
    'Имеет значение и обстановка. Может быть, тот же разговор на тихой улице даётся вам легче, чем за шумным столом?',
    'The setting matters too. Would the same conversation feel easier on a quiet street than at a noisy table?',
  ],
  ALX: [
    'Слова для переживаний порой появляются по дороге домой. Можно вернуться к разговору, когда станет яснее, что именно вас тронуло.',
    'Words for a feeling might come on the way home. You can return to the conversation once you know what moved you.',
  ],
  DIR: [
    'Вам может быть легче, когда удаётся прямо назвать, чего хочется. С другого человека это тоже снимает часть догадок.',
    'Putting your wishes into words may feel easier. It gives the other person less to guess about too.',
  ],
  PAG: [
    'Случается ли, что вы соглашаетесь сразу, а настоящее «не хочу» замечаете уже потом? Иногда стоит взять время до ответа.',
    'Do you sometimes say yes and only later notice a quiet no? It can help to ask for time before answering.',
  ],
  HON: [
    'В общей работе вы, возможно, обращаете внимание и на то, кому достанется признание за незаметные хлопоты.',
    'In shared work you might also notice who gets credit for the quiet effort behind the scenes.',
  ],
  HUM: [
    'Даже в споре может хотеться, чтобы ценную мысль собеседника услышали.',
    'Even in an argument you may want a good idea from the other person to be heard.',
  ],
  KAN: [
    'Возможно, вам легче строить общие планы, когда у каждого остаётся возможность передумать.',
    'Shared plans may feel easier when everyone can change their mind.',
  ],
  FAI: [
    'Иногда вам, возможно, проще дать человеку время объясниться, прежде чем делать выводы.',
    'You might prefer giving someone time to explain before drawing conclusions.',
  ],
  MAC: [
    'Если есть несколько путей к цели, возможно, вы заранее прикидываете, на что согласится каждый участник.',
    'When there are several routes to a goal you might think ahead about what each person would accept.',
  ],
}
function PersonalStory({ model }: Props) {
  const lang = useLocale() === 'ru' ? 'ru' : 'en'
  const ru = lang === 'ru'
  const [first, second] = model.roles
  const has = (code: Role) => model.strong.includes(code)
  const attention = model.tentative.find((c) => c === 'INA' || c === 'HYI')
  const extra = [...new Set<Role>(['ASD', 'ALX', ...model.strong])].filter((c) => has(c) && layers[c]).slice(0, 2)
  const party = first === 'SZD' && second === 'HIS'
  const close = (first === 'AVD' && second === 'DEP') || (first === 'DEP' && second === 'AVD')
  const codes = [...model.roles.slice(0, 2), ...extra, ...(attention ? [attention] : [])]
  if (!codes.length) { return null }
  const idx = ru ? 0 : 1
  const tension = second && getTraitPair(first, second, lang)
  const reflections: string[] = []
  if (tension) {
    reflections.push(
      ...(close
        ? [
          ru
            ? 'Иногда особенно хочется, чтобы позвали, и особенно страшно услышать отказ. Можно предложить короткую встречу с одним знакомым человеком.'
            : 'You may long to be invited yet dread a refusal. Try suggesting a short meeting with one familiar person.',
        ]
        : []),
      tension[0],
      tension[1],
      tension[2],
    )
  }
  if (has('ASD') && attention) {
    reflections.push(
      ru
        ? 'Предварительный пример. Новизна может увлекать, а смена всех планов сразу утомлять. Что, если оставить привычное время встречи и менять маршрут?'
        : 'Tentative example. Novelty may appeal while changing every plan feels tiring. Keep the usual meeting time and vary the route.',
    )
  }
  if (model.roles.slice(0, 2).includes('OBC') && attention) {
    reflections.push(
      ru
        ? 'Предварительный пример. Если трудно начать из-за множества деталей, попробуйте разделить первый черновик и финальную проверку.'
        : 'Tentative example. If details get in the way of starting, try separating a rough draft from the final check.',
    )
  }
  if (extra.includes('ALX') && extra.includes('DIR')) {
    reflections.push(
      ru
        ? 'Можно хотеть говорить прямо и ещё не знать, что чувствуешь. «Мне нужно время, потом я вернусь» тоже честный ответ.'
        : 'You can want to speak frankly while searching for a feeling word. “I need time and I’ll come back” is an honest answer too.',
    )
  }
  const light = model.strong.find((c) => ['HUM', 'KAN', 'FAI'].includes(c))
  const dark = model.strong.find((c) => ['MAC', 'NAR', 'ANT'].includes(c))
  if (light && dark) {
    codes.push(light, dark)
    reflections.push(
      ru
        ? 'Можно учитывать свои интересы и заботиться о других. Когда предлагаете выгодный вам план, попробуйте назвать свою выгоду и оставить другому право отказать.'
        : 'You can care for others and consider your interests. When proposing a plan, name what you gain and leave the other person free to decline.',
    )
  }
  return (
    <article className="book-story" data-personal-story="">
      <p className="hz-kicker">{ru ? 'Один из возможных портретов' : 'One possible portrait'}</p>
      <h2 className="hz-title">{ru ? 'Каково быть мной' : 'What it feels like to be me'}</h2>
      {first && <p className="hz-quote">{practice[first]![lang][0]}</p>}
      {party
        ? (
          <p className="hz-copy">
            {ru
              ? 'И всё же, если вы придёте, через полчаса весь стол, возможно, будет смеяться над вашей историей про поезд. Окружающим запомнится, как вы сияли. А вам ещё и то, как хорошо было потом идти домой в тишине.'
              : 'And yet if you go, half an hour later the whole table might be laughing at your story about the train. They may remember how you lit up. You might also remember the pleasure of walking home in silence.'}
          </p>
        )
        : second && (
          <p className="hz-copy">
            {ru ? 'А бывает, что вы ' : 'At other times you might '}
            {getCharacterReading(second, lang)!.observe}.{' '}
            {ru ? 'Для обеих сторон есть место в одной жизни.' : 'There is room for both in one life.'}
          </p>
        )}
      {extra.map((c) => <p className="hz-copy" key={c}>{layers[c]![idx]}</p>)}
      {attention && (
        <p className="hz-note">
          <a className="hz-link" href="#reading-focus">
            {ru ? 'Предварительно · внимание' : 'Preliminary · attention'}
          </a>
          {' · '}
          {attention === 'INA'
            ? (ru
              ? 'Бывает ли, что вы увлекаетесь разговором и теряете нить после одного уведомления?'
              : 'Do you ever lose the thread of an engaging talk after one notification?')
            : (ru
              ? 'Иногда мысль уже готова, а очередь говорить ещё не пришла. Знакомо?'
              : 'Sometimes the thought arrives before your turn to speak. Does this sound familiar?')}
        </p>
      )}
      <details className="book-fold">
        <summary>{ru ? 'На чём основан портрет' : 'What this portrait draws on'}</summary>
        <p className="hz-note">
          {ru
            ? 'Это вымышленный пример. Показаны заметные темы от 40% баллов. Один ответ может влиять на несколько шкал. Предварительные наблюдения оставляем вопросами. По тесту нельзя поставить диагноз.'
            : 'An illustrative story using themes from 40% of points. Answers can affect multiple scales. Preliminary observations are questions. This is not a diagnosis.'}
        </p>
        {model.rows.filter((row) => codes.includes(row.code)).map((row) => (
          <a key={row.code} className="synthesis-row" href={'#axis-' + row.code}>
            {row.code} · {formatProfilePercent(row.score!, lang)} · {ru ? 'ответов' : 'answers'} {row.answered}
            {model.tentative.includes(row.code) && (ru ? ' · предварительно' : ' · preliminary')} →
          </a>
        ))}
      </details>
      {!!reflections.length && (
        <details className="book-fold">
          <summary>
            <span>{ru ? 'Почему мне хочется разного?' : 'Why do I feel pulled in different directions?'}</span>
          </summary>
          {tension && <p className="hz-quote">{getPairQuestion(first, second, lang)}</p>}
          {reflections.map((s) => <p key={s} className="hz-copy book-passage">{s}</p>)}
        </details>
      )}
      {first && (
        <>
          <details className="book-fold">
            <summary>{ru ? 'Цена моих сильных сторон' : 'What my strengths can cost'}</summary>
            {model.roles.slice(0, 2).map((c) => {
              const [, cost, step] = practice[c]![lang]
              return (
                <section key={c} className="book-passage">
                  <h3 className="hz-title">{getCharacterReading(c, lang)!.strengths[0]}</h3>
                  <p>{ru ? 'Возможная цена — ' : 'Possible cost — '}{cost}.</p>
                  <p className="hz-copy">{step}</p>
                </section>
              )
            })}
          </details>
          <aside className="book-accept">
            <h3 className="hz-title">{ru ? 'Вам можно' : 'It’s okay to'}</h3>
            {model.roles.slice(0, 2).map((c) => <p key={c}>{ru ? 'Можно ' : 'You can '}{practice[c]![lang][3]}.</p>)}
            <p className="hz-note">
              {ru
                ? 'Ваши потребности важны. Другой человек тоже вправе отказаться. Если вам или кому-то рядом тяжело, можно искать поддержку.'
                : 'Your needs matter. Others can decline too. You can seek support when things get hard for you or someone close.'}
            </p>
          </aside>
        </>
      )}
    </article>
  )
}

export function BookOverview({ model }: Props) {
  return (
    <section className="personal-book ym-hide-content" data-print-hide="">
      <PersonalStory model={model} />
      <div>
        <Contents />
        <RoleCard roles={model.roles} />
      </div>
    </section>
  )
}
