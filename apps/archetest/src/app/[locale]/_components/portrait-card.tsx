'use client'

import { useLocale } from 'next-intl'
import { useRef, useState } from 'react'
import { AddPhrase, cardLimit, type CardLine, usePortraitBook } from './portrait-book'

function CardActions(
  { title, entries, ru }: { title: string; entries: { label: string; text: string }[]; ru: boolean },
) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const text = [title, ...entries.map((e) => e.label + '\n' + e.text)].join('\n\n')
  async function act(action: 'download' | 'copy' | 'share') {
    setMessage('')
    setBusy(true)
    try {
      if (action === 'download') {
        const { renderPortraitCard } = await import('../_lib/portrait-card')
        const png = await renderPortraitCard(title, entries)
        const link = document.createElement('a')
        const url = URL.createObjectURL(png)
        link.href = url
        link.download = png.name
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
      } else if (action === 'copy') {
        await navigator.clipboard.writeText(text)
        setMessage(ru ? 'Текст скопирован' : 'Text copied')
      } else {
        await navigator.share({ text })
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') { return }
      setMessage(
        ru
          ? 'Не получилось. Текст остался здесь, его можно выделить и скопировать вручную.'
          : 'That didn’t work. Your text is still here. Select and copy it manually.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="hz-row">
        <button type="button" className="hz-button" disabled={busy} onClick={() => act('download')}>
          {ru ? 'Скачать PNG' : 'Download PNG'}
        </button>
        <button type="button" className="hz-chip" disabled={busy} onClick={() => act('copy')}>
          {ru ? 'Скопировать текст' : 'Copy text'}
        </button>
        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <button
            type="button"
            className="hz-chip"
            disabled={busy}
            onClick={() => act('share')}
          >
            {ru ? 'Поделиться текстом' : 'Share text'}
          </button>
        )}
      </div>
      <p className="hz-note" role="status">{message}</p>
    </>
  )
}

export function PortraitCard() {
  const book = usePortraitBook()
  const ru = useLocale() === 'ru'
  const next = useRef(0)
  const list = useRef<HTMLElement>(null)
  if (!book) { return null }
  const { lines, setLines, notes } = book
  const topics = ru
    ? ['Что мне важно', 'Что меня радует', 'Как мне помочь', 'Когда мне трудно', 'Как я проявляю заботу']
    : ['What matters to me', 'What brings me joy', 'How to support me', 'When I struggle', 'How I show I care']
  const title = ru ? 'Как со мной лучше общаться' : 'How to connect with me'
  const entries = lines.map(({ topic, text }) => ({ label: topics[topic], text: text.trim().replace(/\s+/g, ' ') }))
    .filter((item) => item.text)
  const suggestions = notes.filter((n) => n.reaction !== 'no' && !lines.some((line) => line.id === n.text))
  function edit(id: string, changes: Partial<Pick<CardLine, 'text' | 'topic'>>) {
    setLines((current) => current.map((line) => line.id === id ? { ...line, ...changes } : line))
  }
  return (
    <section
      ref={list}
      id="guide-card"
      data-print-hide=""
      data-horizon="auto"
      tabIndex={-1}
      className="book-card synthesis-narrow ym-hide-content"
    >
      <p className="hz-kicker">{ru ? 'Инструкция ко мне · Короткая версия' : 'A guide to me · Short version'}</p>
      <h2 className="hz-title">{ru ? 'Карточка для близких' : 'My card for others'}</h2>
      <p className="hz-copy">
        {ru
          ? 'Выберите до четырёх фраз в главах о характере или напишите свои. Их можно менять. Черновик исчезнет после перезагрузки страницы.'
          : 'Pick up to four phrases in the character chapters or write your own. You can edit each one. Reloading clears the draft.'}
      </p>
      {suggestions.length > 0 && lines.length < cardLimit && (
        <details className="book-fold">
          <summary>{ru ? 'Выбрать из моих отметок' : 'Choose from my notes'}</summary>
          {suggestions.map((n) => (
            <div className="book-passage" key={n.text}>
              <p>{n.text}</p>
              <AddPhrase text={n.text} />
            </div>
          ))}
        </details>
      )}
      {lines.map(({ id, topic, text }, i) => (
        <div key={id} className="book-editor">
          <label>
            {ru ? 'Раздел ' + (i + 1) : 'Section ' + (i + 1)}
            <select className="hz-field" value={topic} onChange={(e) => edit(id, { topic: Number(e.target.value) })}>
              {topics.map((label, index) => <option key={label} value={index}>{label}</option>)}
            </select>
          </label>
          <label>
            {ru ? 'Моя фраза ' + (i + 1) : 'My phrase ' + (i + 1)}
            <textarea
              rows={4}
              maxLength={260}
              className="hz-field ym-disable-keys"
              autoComplete="off"
              value={text}
              onChange={(e) => edit(id, { text: e.target.value })}
            />
          </label>
          <div className="hz-row">
            <span className="hz-note">{text.length} / 260</span>
            <button type="button" className="hz-link" onClick={() => setLines((old) => old.filter((l) => l.id !== id))}>
              {ru ? 'Убрать фразу ' + (i + 1) : 'Remove phrase ' + (i + 1)}
            </button>
          </div>
        </div>
      ))}
      <div className="hz-row">
        {lines.length < cardLimit && (
          <button
            type="button"
            className="hz-chip"
            onClick={() => {
              const id = 'draft-' + next.current++
              setLines((old) => [...old, { id, topic: 0, text: '' }])
              requestAnimationFrame(() => list.current?.querySelectorAll('textarea')[lines.length]?.focus())
            }}
          >
            {ru ? 'Написать свою фразу' : 'Write my own phrase'}
          </button>
        )}
        <a href="#profile-summary" className="hz-link">{ru ? 'Выбрать в портрете' : 'Choose in portrait'}</a>
      </div>
      {entries.length > 0 && (
        <>
          <p className="hz-note">
            {ru
              ? 'Проверьте текст перед отправкой. На карточке будут только заголовок и эти строки. Сохранённые копии нельзя отозвать.'
              : 'Review the text before sharing. Only the title and these lines appear on the card. Saved copies cannot be recalled.'}
          </p>
          <div data-card-preview="" data-horizon="night">
            <h3 className="hz-title">{title}</h3>
            {entries.map(({ label, text }, i) => (
              <div key={i}>
                <h4>{label}</h4>
                <p>{text}</p>
              </div>
            ))}
          </div>
          <CardActions key={JSON.stringify(entries)} title={title} entries={entries} ru={ru} />
        </>
      )}
      <a className="hz-link" href="#my-instruction">{ru ? 'Читать полную инструкцию' : 'Read the full guide'}</a>
    </section>
  )
}
