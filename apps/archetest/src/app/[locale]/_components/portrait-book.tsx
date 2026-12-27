'use client'

import { useLocale } from 'next-intl'
import { createContext, type ReactNode, useContext, useState } from 'react'
import { getPersonalityType, type PersonalityTypeCode } from '../_data/personality-types'
import { type PortraitStory, portraitStory } from '../_data/portrait-stories'
import { shortScenes } from '../_data/short-scenes'
import type { Theme } from '../_lib/experience-topics'
import { RoleIllustration } from './role-illustration'
import './portrait-book.css'

type Reaction = 'yes' | 'maybe' | 'no'
interface Note {
  text: string
  reaction: Reaction
}
export interface CardLine {
  id: string
  topic: number
  text: string
}
export const cardLimit = 4
const choices: Reaction[] = ['yes', 'maybe', 'no']
const wording = {
  ru: { yes: 'Узнаю себя', maybe: 'Отчасти', no: 'Совсем не про меня' },
  en: { yes: 'That’s me', maybe: 'Partly', no: 'Not like me' },
}
function useBookState(page: string) {
  const [done, setDone] = useState<string[]>([])
  const [last, setLast] = useState('')
  if (last !== page && page && (page.startsWith('trait-') || page.startsWith('reading-'))) { setLast(page) }
  const [notes, setNotes] = useState<Note[]>([])
  const [lines, setLines] = useState<CardLine[]>([])
  function reactTo(text: string, reaction: Reaction) {
    setNotes((old) => {
      const others = old.filter((item) => item.text !== text)
      return old.some((item) => item.text === text && item.reaction === reaction)
        ? others
        : [...others, { text, reaction }]
    })
  }
  return { notes, reactTo, lines, setLines, done, setDone, last }
}
const Book = createContext<ReturnType<typeof useBookState> | null>(null)
export function usePortraitBook() {
  return useContext(Book)
}

// Смена владельца или результата размонтирует этот черновик. В снимки инструкции он не входит.
export function PortraitBook({ children, page = '' }: { children: ReactNode; page?: string }) {
  const value = useBookState(page)
  return <Book.Provider value={value}>{children}</Book.Provider>
}

export function AddPhrase({ text, topic = 0 }: { text: string; topic?: number }) {
  const book = usePortraitBook()
  const ru = useLocale() === 'ru'
  if (!book) { return null }
  const added = book.lines.some((line) => line.id === text)
  if (added || book.lines.length >= cardLimit) {
    return (
      <a href="#guide-card" className="hz-link">
        {added
          ? (ru ? 'В карточке · Изменить' : 'On card · Edit')
          : (ru ? 'Карточка заполнена · Изменить' : 'Card full · Edit')}
      </a>
    )
  }
  return (
    <button
      type="button"
      className="hz-link"
      onClick={() => book.setLines((old) => [...old, { id: text, topic, text }])}
    >
      {ru ? 'В карточку' : 'Add to card'}
    </button>
  )
}

function ShortScene({ phrase }: { phrase: string }) {
  const ru = useLocale() === 'ru'
  const [draft, setDraft] = useState(phrase)
  return (
    <details data-short="" className="book-fold" data-print-hide="">
      <summary>{ru ? 'Сформулировать для близких' : 'Put this into words'}</summary>
      <label>
        {ru ? 'Можно сказать своими словами' : 'Make it your own'}
        <textarea
          className="hz-field"
          maxLength={260}
          value={draft}
          rows={3}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      {draft.trim() && <AddPhrase text={draft.trim()} />}
    </details>
  )
}

function Response({ text, phrase }: { text: string; phrase?: string }) {
  const book = usePortraitBook()
  const lang = useLocale() === 'ru' ? 'ru' : 'en'
  if (!book) { return null }
  const active = book.notes.find((item) => item.text === text)?.reaction
  return (
    <>
      <div className="book-response" role="group" aria-label={text} data-print-hide="">
        {choices.map((key) => (
          <button
            type="button"
            key={key}
            className="hz-chip"
            aria-pressed={active === key}
            onClick={() => book.reactTo(text, key)}
          >
            {wording[lang][key]}
          </button>
        ))}
        {active !== 'no' && <AddPhrase text={text} />}
      </div>
      {phrase && active !== 'no' && <ShortScene phrase={phrase} key={text} />}
    </>
  )
}

export function NotesLink() {
  const book = usePortraitBook()
  const ru = useLocale() === 'ru'
  return book?.notes.length
    ? (
      <a href="#portrait-notes" className="hz-link">
        {ru ? 'Посмотреть мои отметки' : 'View my notes'} · {book.notes.length}
      </a>
    )
    : null
}

export function PersonalNotes() {
  const book = usePortraitBook()
  const ru = useLocale() === 'ru'
  if (!book || (!book.notes.length && !book.lines.length)) { return null }
  return (
    <section
      data-portrait-notes=""
      id="portrait-notes"
      tabIndex={-1}
      data-print-hide=""
      className="book-notes ym-hide-content"
    >
      <h2 className="hz-title">{ru ? 'Мой портрет по отметкам' : 'My portrait in my own choices'}</h2>
      <p className="hz-note">
        {ru
          ? 'Личные отметки не меняют баллы. В карточку попадут только фразы, которые вы добавите отдельно. После обновления страницы черновик исчезнет.'
          : 'These private choices leave scores unchanged. Only phrases you add separately go on your card. Reloading clears the draft.'}
      </p>
      {choices.map((key) => {
        const notes = book.notes.filter((note) => note.reaction === key)
        if (!notes.length) { return null }
        return (
          <details key={key} className="book-fold" open={key !== 'no'}>
            <summary>{wording[ru ? 'ru' : 'en'][key]} · {notes.length}</summary>
            {notes.map((note) => (
              <div className="book-passage" key={note.text}>
                <p>{note.text}</p>
                <Response text={note.text} />
              </div>
            ))}
          </details>
        )
      })}
      <a className="hz-link" href="#guide-card">
        {ru ? 'Открыть карточку для близких' : 'Open my card for others'} · {book.lines.length}/{cardLimit}
      </a>
    </section>
  )
}

export function RolePages({ code }: { code: PersonalityTypeCode }) {
  const ru = useLocale() === 'ru'
  const story = portraitStory(code, ru ? 'ru' : 'en')
  const role = getPersonalityType(code)
  if (!story) { return null }
  return (
    <StoryPages
      story={story}
      kind="role"
      sceneKey={code}
      header={
        <header>
          <RoleIllustration code={code} />
          <div>
            <p className="hz-kicker">{ru ? 'Образ в ролевой игре' : 'Role-playing class'}</p>
            <h3 className="hz-title">{ru ? role.archetype : role.archetypeEn}</h3>
            <p className="hz-note">
              {ru
                ? 'Как в RPG, можно сочетать разные роли. Вы сами решаете, что вам подходит.'
                : 'Like in an RPG, roles can be combined. You decide what fits.'}
            </p>
          </div>
        </header>
      }
    />
  )
}

export function StoryPages(
  { story, header, kind, sceneKey }: {
    sceneKey: PersonalityTypeCode | Theme
    story: PortraitStory
    header: ReactNode
    kind: 'role' | 'needs' | 'state'
  },
) {
  const ru = useLocale() === 'ru'
  const labels = kind !== 'role'
    ? (ru
      ? ['Что я замечаю', 'Что помогает', 'Что истощает', 'Что я пробую', 'О чём хочу попросить', 'В отношениях']
      : ['What I notice', 'What helps', 'What drains me', 'What I try', 'What I want to ask for', 'In relationships'])
    : ru
    ? [
      'Возможная сильная сторона',
      'Восстановление',
      'Что истощает',
      'Привычная защита',
      'Чему хочу научиться',
      'В отношениях',
    ]
    : ['Possible strength', 'Recharging', 'Energy drain', 'Usual defence', 'Room to grow', 'In relationships']
  return (
    <section data-portrait-role={kind === 'role' ? '' : undefined} className="book-role">
      {header}
      <h3 className="hz-title">{ru ? 'Возможно, вы слышали…' : 'You may have heard…'}</h3>
      <p className="hz-quote">
        {story.heard.map((line) => <span key={line}>{ru ? '«' + line.replace(/\.$/, '') + '»' : '“' + line + '”'}
        </span>)}
      </p>
      <p className="hz-copy">{story.support}</p>
      <p className="hz-note" data-print-hide="">
        {ru
          ? 'Отмечайте знакомое. Повторное нажатие снимет отметку. Ваши заметки и карточка останутся здесь до перезагрузки страницы. Баллы не изменятся.'
          : 'Mark what fits. Press again to undo. Your notes and card stay here until you reload. Scores stay the same.'}
      </p>
      <details className="book-fold">
        <summary>
          {kind === 'state'
            ? (ru ? 'Мои наблюдения и опоры' : 'What I notice and what helps')
            : ru
            ? 'Мои сильные стороны и потребности'
            : 'My strengths and needs'}
        </summary>
        <dl>
          {story.facets.map((text, i) => (
            <div key={text} className="book-passage">
              <dt>{labels[i]}</dt>
              <dd>
                <p>{text}</p>
                <Response text={text} />
              </dd>
            </div>
          ))}
        </dl>
      </details>
      <details className="book-fold">
        <summary>{ru ? 'Каково быть мной · 3 истории' : 'What it feels like · 3 stories'}</summary>
        <p className="hz-note">
          {ru
            ? 'Вымышленные сцены от первого лица. Какая из них вам знакома?'
            : 'Three fictional scenes in the first person. Do any feel familiar?'}
        </p>
        {story.scenes.map((text, i) => (
          <div data-vignette="" className="book-passage" key={text}>
            <p className="hz-kicker">0{i + 1} / 03</p>
            <p className="hz-quote">{text}</p>
            <Response text={text} phrase={shortScenes[sceneKey]?.[ru ? 'ru' : 'en'][i]} />
          </div>
        ))}
      </details>
      <details className="book-fold">
        <summary>{ru ? 'Как меня могут неправильно понять' : 'How I might be misunderstood'}</summary>
        {story.views.map(([outside, inside]) => (
          <div className="book-passage" key={outside} data-misreading="">
            <p className="hz-note">{ru ? 'Со стороны' : 'From the outside'}</p>
            <p>{ru ? '«' + outside + '»' : '“' + outside + '”'}</p>
            <p className="hz-note">{ru ? 'Что, возможно, хочется сказать' : 'What I might want to say'}</p>
            <p className="hz-quote">{inside}</p>
            <Response text={inside} />
          </div>
        ))}
      </details>
      <NotesLink />
      <aside className="book-accept">
        <h3 className="hz-title">
          {kind !== 'role'
            ? (ru ? 'Что важно помнить о себе' : 'What to remember about yourself')
            : ru
            ? 'Что во мне не нужно исправлять'
            : 'What I can keep as it is'}
        </h3>
        <p className="hz-copy">{story.accept}</p>
        <h4>{ru ? 'Когда стоит присмотреться' : 'When to take a closer look'}</h4>
        <p className="hz-copy">{story.watch}</p>
      </aside>
    </section>
  )
}

const sections: Partial<
  Record<PersonalityTypeCode, [chapter: number, ru: string, en: string, prompt: string, promptEn: string]>
> = {
  PAR: [
    12,
    'параноидное',
    'paranoid',
    'На что человек опирается, когда решает, кому доверять?',
    'What does someone rely on when deciding whom to trust?',
  ],
  SZT: [
    12,
    'шизотипическое',
    'schizotypal',
    'Как человек связывает впечатления и какой смысл придаёт совпадениям?',
    'How does someone connect impressions and make sense of coincidences?',
  ],
  SZD: [
    12,
    'шизоидное',
    'schizoid',
    'Как человек описывает желанную дистанцию и что для него значит близость?',
    'How does someone describe the distance they prefer and what closeness means to them?',
  ],
  DEP: [
    8,
    'зависимое',
    'dependent',
    'Какие решения хочется разделить с другим и что кажется трудным без поддержки?',
    'Which choices feel easier to share and what seems hard without support?',
  ],
  AVD: [
    9,
    'избегающее',
    'avoidant',
    'Как ожидание оценки влияет на решение пойти на встречу?',
    'How does anticipating judgement affect the decision to meet someone?',
  ],
  OBC: [
    10,
    'обсессивно-компульсивное',
    'obsessive–compulsive',
    'В какой момент стремление сделать хорошо начинает мешать закончить работу?',
    'When does wanting to do a good job get in the way of finishing it?',
  ],
  NAR: [
    14,
    'нарциссическое',
    'narcissistic',
    'Что происходит с представлением о себе после критики или похвалы?',
    'How does criticism or praise change the way someone sees themselves?',
  ],
  HIS: [
    15,
    'гистрионное',
    'histrionic',
    'Какую роль в разговоре играет видимый отклик собеседника?',
    'What part does a listener’s visible response play in a conversation?',
  ],
  ANT: [
    16,
    'антисоциальное',
    'antisocial',
    'Как человек объясняет себе правила и последствия своих решений для других?',
    'How does someone understand rules and the effects of their choices on others?',
  ],
  BOR: [
    17,
    'пограничное',
    'borderline',
    'Как меняется смысл одного и того же поступка в моменты близости и ссоры?',
    'How might the same action look different in moments of connection and conflict?',
  ],
}
export function BeckReading({ code }: { code: PersonalityTypeCode }) {
  const ru = useLocale() === 'ru'
  const section = sections[code]
  if (!section) { return null }
  const [number, term, termEn, prompt, promptEn] = section
  const contents =
    'https://www.guilford.com/books/Cognitive-Therapy-of-Personality-Disorders/Beck-Davis-Freeman/9781462525812/contents'
  return (
    <li data-beck="">
      <a
        target="_blank"
        rel="noopener noreferrer"
        href={ru
          ? 'https://www.piter.com/product/kognitivnaya-psihoterapiya-rasstroystv-lichnosti-3-e-izdanie-pererabotannoe-i-dopolnennoe'
          : contents}
      >
        {ru
          ? 'А. Бек, Д. Дэвис, А. Фримен. Когнитивная психотерапия расстройств личности, 3-е издание'
          : 'A. Beck, D. Davis & A. Freeman. Cognitive Therapy of Personality Disorders, 3rd edition'} ↗
      </a>
      <p className="hz-copy">
        {ru
          ? 'Глава ' + number + ' · ' + term
            + ' расстройство личности. ' + prompt
          : 'Chapter ' + number + ' · ' + termEn
            + ' personality disorder. ' + promptEn}
      </p>
      {ru && <a target="_blank" rel="noopener noreferrer" href={contents}>Нумерация глав по английскому изданию ↗</a>}
    </li>
  )
}
