'use client'

import { useLocale } from 'next-intl'
import { getExperience } from '../_data/experience-chapters'
import { getTraitChapter } from '../_data/trait-chapters'
import { topics } from '../_lib/experience-topics'
import type { PersonalBook, Role } from '../_lib/personal-book'
import { CHARACTER_CODES } from '../_lib/profile-sections'
import { BeckReading } from './portrait-book'

type Shelf = 'self' | 'relationships' | 'practice'
interface Choice {
  id: string
  title: string
  reason: string
  shelf: Shelf
  note: string
  book: { title: string; url: string }
  level: string
}
const mcw: Partial<Record<Role, number>> = { ANT: 7, NAR: 8, SZD: 9, PAR: 10, OBC: 13, HIS: 14 }

export function ReadingLibrary({ model }: { model: PersonalBook }) {
  const ru = useLocale() === 'ru'
  const lang = ru ? 'ru' : 'en'
  const levels = ru
    ? ['Для знакомства', 'Вдумчивое чтение', 'Для специалистов']
    : ['Introductory', 'In depth', 'Specialist']
  const shelves = {
    self: ru ? 'Чтобы лучше понять себя' : 'Understanding myself',
    relationships: ru ? 'Чтобы улучшить отношения' : 'Relationships',
    practice: ru ? 'Практические упражнения' : 'Practical exercises',
  }
  function trait(code: Role): Choice {
    const ch = getTraitChapter(code, lang)!
    return {
      ...ch,
      id: 'trait-' + code,
      reason: ru ? 'По заметной черте' : 'From a prominent trait',
      shelf: ch.book.url.includes('who.int') ? 'practice' : 'self',
      level: levels[0],
    }
  }
  function topicChoice(t: typeof topics[number]): Choice {
    const ch = getExperience(t.id, lang)
    const shelf = ['light', 'dark', 'closeness', 'protest', 'resonance', 'limits'].includes(t.id)
      ? 'relationships'
      : ['interest', 'candour', 'focus'].includes(t.id)
      ? 'practice'
      : 'self'
    return {
      id: 'reading-' + t.id,
      title: t[lang][1],
      reason: ru ? 'По теме ваших ответов' : 'From your answers',
      note: ch.note,
      book: ch.book,
      shelf,
      level: levels[['energy', 'interest', 'fairness', 'body'].includes(t.id) ? 1 : 0],
    }
  }
  const suggestions: Choice[] = model.roles.map(trait)
  for (const c of model.strong) {
    // Главы о состоянии и экспериментальных шкалах доступны для самостоятельного выбора.
    const topic = topics.find((t) =>
      t.codes.some((k) => k === c) && !['rhythm', 'energy', 'interest', 'limits', 'light', 'dark'].includes(t.id)
    )
    if (topic) { suggestions.push(topicChoice(topic)) }
  }
  const all = [...CHARACTER_CODES.map(trait), ...topics.map(topicChoice)]
  const starters: Choice[] = []
  if (suggestions.length) {
    const options = [
      ...suggestions,
      ...['feelings', 'candour', 'protest', 'resonance'].map((id) => {
        const item = all.find((b) => b.id === 'reading-' + id)!
        return { ...item, reason: ru ? 'Для общего знакомства' : 'General reading' }
      }),
    ]
    for (const choice of options) {
      if (starters.every((s) => s.book.url !== choice.book.url)) { starters.push(choice) }
      if (starters.length === 3) { break }
    }
  }
  const entry = (c: Choice) => (
    <div key={c.id} className="book-passage">
      <p className="hz-note">{c.level} · {c.reason}</p>
      <a target="_blank" rel="noopener noreferrer" className="hz-link" href={c.book.url}>{c.book.title} ↗</a>
      <p className="hz-copy">{c.note}</p>
      <a className="hz-link" href={'#' + c.id}>{c.title} →</a>
    </div>
  )
  const first = model.roles[0]
  const number = mcw[first]
  const seen = new Set<string>()
  const catalogue = all.filter((c) => {
    if (seen.has(c.book.url)) { return false }
    seen.add(c.book.url)
    return true
  })
  return (
    <article className="personal-library">
      <p className="hz-kicker">{ru ? 'Личная книга' : 'Personal book'}</p>
      <h2 className="hz-chapter">{ru ? 'Моя библиотека' : 'My library'}</h2>
      <p className="hz-note">
        {ru
          ? 'Сложность — редакционная оценка. Английские названия ведут к англоязычным изданиям. Подборка для чтения не служит заключением о здоровье.'
          : 'Difficulty is an editorial estimate. Reading suggestions make no claims about your health.'}
      </p>
      {starters.length
        ? (
          <section data-starters="">
            <h3 className="hz-title">{ru ? 'С чего начать' : 'Start here'}</h3>
            {starters.map(entry)}
          </section>
        )
        : (
          <p className="hz-copy">
            {ru
              ? 'Пока оснований для личного подбора мало. Выберите интересующую тему ниже.'
              : 'There is little to base a personal selection on yet. Browse any topic below.'}
          </p>
        )}
      {(Object.keys(shelves) as Shelf[]).map((s) => (
        <details key={s} className="book-fold">
          <summary>{shelves[s]}</summary>
          {catalogue.filter((c) => c.shelf === s).map((c) =>
            entry({ ...c, reason: ru ? 'По теме главы' : 'By chapter topic' })
          )}
        </details>
      ))}
      <details className="book-fold">
        <summary>{ru ? 'Для глубокого погружения' : 'Further study'} · {levels[2]}</summary>
        <p className="hz-note">
          {ru
            ? 'Клинические модели для профессионального чтения. Знакомый пример не означает наличие расстройства.'
            : 'Clinical frameworks for professional reading. Recognising an example does not establish a disorder.'}
        </p>
        <ul>
          {first ? <BeckReading code={first} /> : (
            <li className="book-passage">
              <a
                className="hz-link"
                target="_blank"
                rel="noopener noreferrer"
                href="https://www.guilford.com/books/Cognitive-Therapy-of-Personality-Disorders/Beck-Davis-Freeman/9781462525812/contents"
              >
                {ru
                  ? 'Бек, Дэвис, Фримен. Когнитивная психотерапия расстройств личности · Введение'
                  : 'Beck, Davis & Freeman. Cognitive Therapy of Personality Disorders · Introduction'} ↗
              </a>
            </li>
          )}
          <li className="book-passage">
            <a
              className="hz-link"
              href="https://www.guilford.com/books/Psychoanalytic-Diagnosis/Nancy-McWilliams/9781462543694/contents"
              target="_blank"
              rel="noopener noreferrer"
            >
              {ru ? 'Нэнси Мак-Вильямс. Психоаналитическая диагностика' : 'Nancy McWilliams. Psychoanalytic Diagnosis'}
              {' '}
              ↗
            </a>
            <p>
              {ru
                ? 'Начните с главы 3 об уровнях организации личности.'
                : 'Start with chapter 3 on levels of personality organisation.'} {number && (ru
                  ? 'Для сравнения подходов прочтите также главу ' + number + ' английского издания.'
                  : 'Compare perspectives in chapter ' + number + ' of the English edition.')}
            </p>
          </li>
        </ul>
      </details>
    </article>
  )
}
