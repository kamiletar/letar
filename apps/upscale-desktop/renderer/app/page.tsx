'use client'

import { useEffect, useState } from 'react'
import type { State } from '../types/electron'
import './style.css'

export default function Home() {
  const [state, setState] = useState<State>({ items: [], busy: false, message: '' })
  const [drag, setDrag] = useState(false)
  useEffect(() => window.electronAPI.listen(setState), [])
  const { items, busy, message } = state
  const done = items.filter((item) => item.output).length
  const count = items.length
  const failed = items.filter((item) => item.error).length
  return (
    <main
      onDragOver={(event) => {
        event.preventDefault()
        setDrag(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) { setDrag(false) }
      }}
      onDrop={(event) => {
        event.preventDefault()
        setDrag(false)
        void window.electronAPI.drop(Array.from(event.dataTransfer.files))
      }}
    >
      <header>
        <h1>
          Upscale <em>8×</em>
        </h1>
        <span>Real-ESRGAN · CPU · 4× → 2×</span>
      </header>
      <section className={['drop', drag ? 'active' : '', count ? 'compact' : ''].join(' ')}>
        {!count && (
          <>
            <div className="symbol" aria-hidden="true">↗</div>
            <h2>Перетащите картинки сюда</h2>
            <p>PNG, JPG или WebP</p>
          </>
        )}
        <div className="buttons">
          <button className="main" onClick={() => window.electronAPI.select(false)}>
            {count ? 'Добавить файлы' : 'Выбрать картинки'}
          </button>
          <button onClick={() => window.electronAPI.select(true)}>Выбрать папку</button>
          {!!count && <button disabled={busy} onClick={() => window.electronAPI.clear()}>Очистить</button>}
        </div>
      </section>
      {!!count && (
        <section className="list">
          <div className="stats" role="status">Готово {done} из {count}{failed > 0 && ' · Ошибок ' + failed}</div>
          <ul>
            {items.map((item, index) => (
              <li key={index}>
                <b title={item.name}>{item.name}</b>
                <span className={item.error ? 'error' : ''}>{item.status}</span>
                {item.output
                  ? <button onClick={() => window.electronAPI.open(index)}>Показать в папке</button>
                  : <progress aria-label={item.name} value={item.progress} max={100} />}
              </li>
            ))}
          </ul>
        </section>
      )}
      {message && <p role="status">{message}</p>}
      <footer>
        <span>
          Результат в PNG<br />
          <strong>output</strong> рядом с оригиналом
        </span>
        {busy
          ? <button onClick={() => window.electronAPI.stop()}>Остановить</button>
          : (
            <button className="main" disabled={count === done} onClick={() => window.electronAPI.start()}>
              {failed ? 'Повторить ошибки' : 'Увеличить ×8'}
            </button>
          )}
      </footer>
    </main>
  )
}
