import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { expect, it } from 'vitest'
import { HorizonCover } from './horizon-cover'

it.each(['solo', 'pair'] as const)('Обложка %s оставляет видимое имя, ссылку и фокус отчёта', (variant) => {
  const ref = createRef<HTMLHeadingElement>()
  render(
    <HorizonCover
      variant={variant}
      id="report-summary"
      eyebrow="Итоги"
      title={
        <>
          Профиль <em>Анны</em>
        </>
      }
      headingRef={ref}
      intro="Пример"
    >
      <a href="#chart">К графикам</a>
    </HorizonCover>,
  )
  const heading = screen.getByRole('heading', { level: 1, name: 'Профиль Анны' })
  expect(heading).toHaveAttribute('id', 'report-summary')
  expect(heading.closest('[data-horizon]')).toHaveAttribute('data-horizon', 'night')
  expect(heading.closest('[data-cover]')).toHaveAttribute('data-cover', variant)
  ref.current?.focus()
  expect(heading).toHaveFocus()
  expect(screen.getByRole('link', { name: 'К графикам' })).toHaveAttribute('href', '#chart')
})
