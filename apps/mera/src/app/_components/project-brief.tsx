'use client'

import { type FormEvent, useState } from 'react'
import { categories } from '../projects'

export function ProjectBrief({ email }: { email?: string }) {
  const [downloaded, setDownloaded] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const category = String(values.get('category'))
    const description = String(values.get('description')).trim()
    const brief = `Проект для мастерской «Мера»\n\n${category}\n\n${description}\n`

    if (email) {
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Мера — ${category}`)}&body=${
        encodeURIComponent(brief)
      }`
      return
    }

    const url = URL.createObjectURL(new Blob([brief], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'mera-project.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setDownloaded(true)
  }

  return (
    <form className="brief-form" onSubmit={handleSubmit} onChange={() => setDownloaded(false)}>
      <label htmlFor="category">Что вас интересует?</label>
      <select id="category" name="category">
        {categories.map((category) => <option key={category}>{category}</option>)}
      </select>
      <label htmlFor="description">Описание проекта</label>
      <textarea
        id="description"
        name="description"
        rows={4}
        maxLength={1200}
        required
        onChange={(event) =>
          event.currentTarget.setCustomValidity(event.currentTarget.value.trim() ? '' : 'Кратко опишите проект.')}
        placeholder="Например, обеденный стол из ореха на восемь человек…"
      />
      <button className="button button-dark" type="submit">
        {email ? 'Открыть письмо' : 'Скачать бриф'} <span aria-hidden="true">{email ? '↗' : '↓'}</span>
      </button>
      <p className="brief-help" aria-live="polite">
        {email ? 'Черновик откроется в вашем почтовом приложении.' : downloaded
          ? 'Бриф подготовлен. Проверьте загрузки браузера.'
          : 'Вы получите текстовый файл с описанием проекта.'}
      </p>
    </form>
  )
}
