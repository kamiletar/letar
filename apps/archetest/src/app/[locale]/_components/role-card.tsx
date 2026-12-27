'use client'

import { useLocale } from 'next-intl'
import { useState } from 'react'
import { getCharacterReading } from '../_data/character-readings'
import { getPersonalityType } from '../_data/personality-types'
import { practice } from '../_data/role-practice'
import type { Role } from '../_lib/personal-book'
import { roleArt, RoleIllustration } from './role-illustration'

export function RoleCard({ roles }: { roles: Role[] }) {
  const ru = useLocale() === 'ru'
  const lang = ru ? 'ru' : 'en'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const chosen = roles.slice(0, 2)
  if (!chosen.length) { return null }
  const title = chosen.map((code) => {
    const role = getPersonalityType(code)
    return ru ? role.archetype : role.archetypeEn
  }).join(' · ')
  const names = ru
    ? ['Особые способности', 'Восстановление', 'Уязвимости', 'Снаряжение']
    : ['Abilities', 'Recharging', 'Vulnerabilities', 'Equipment']
  const entries = names.map((label, i) => ({
    label,
    text: chosen.map((code) => {
      const [, cost, , , rest, gear] = practice[code]![lang]
      return [getCharacterReading(code, lang)!.strengths.slice(0, 2).join(', '), rest, cost, gear][i]
    }).join(' · '),
  }))
  async function save() {
    setBusy(true)
    setError(false)
    try {
      const { renderPortraitCard } = await import('../_lib/portrait-card')
      const file = await renderPortraitCard(title, entries, chosen.map((code) => roleArt(code)![0]))
      const link = document.createElement('a')
      const url = URL.createObjectURL(file)
      link.href = url
      link.download = file.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <details className="book-fold" data-role-card="" data-print-hide="">
      <summary>
        <span className="role-cover">
          <RoleIllustration code={chosen[0]} />
          <span>{ru ? 'Мой персонаж' : 'My character'} · {title}</span>
        </span>
      </summary>
      <div className="role-sheet" data-horizon="chapter">
        <div className="role-scenes">{chosen.map((code) => <RoleIllustration key={code} code={code} />)}</div>
        <p className="hz-kicker">
          {chosen.length > 1 ? (ru ? 'Мультикласс' : 'Multiclass') : (ru ? 'Мой класс' : 'My class')}
        </p>
        <h3 className="hz-chapter">{title}</h3>
        <dl>
          {entries.map(({ label, text }) => (
            <div key={label} className="book-passage">
              <dt>{label}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="hz-note">
        {ru
          ? 'Игровой образ по заметным чертам характера. На картинке будут только знаки, названия ролей и четыре строки выше.'
          : 'A playful reading of prominent traits. Only the symbols, role names and four entries above go into the image.'}
      </p>
      <button className="hz-button" type="button" onClick={save} disabled={busy}>
        {ru ? 'Скачать персонажа · PNG' : 'Download character · PNG'}
      </button>
      {error && (
        <p role="alert">
          {ru ? 'Не удалось создать картинку. Попробуйте снова.' : 'The image could not be created. Please try again.'}
        </p>
      )}
    </details>
  )
}
