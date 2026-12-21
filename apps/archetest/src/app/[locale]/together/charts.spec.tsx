import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { Charts } from './charts'
import type { Point } from './model'
vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))

afterEach(cleanup)

it.each(['ru', 'en'])('наложение %s · ANT и PSY, выбор стрелкой и неполная таблица', (locale) => {
  const mine: Point[] = [{ code: 'SZD', score: 0 }, { code: 'ANT', score: 65 }, { code: 'NAR', score: 40 }]
  const other: Point[] = [{ code: 'SZD', score: 65 }, { code: 'ANT', score: 35 }]
  const messages = locale === 'ru' ? ru : en
  const { container } = render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <Charts host={true} mine={mine} other={other} name="Alex" />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  const charts = container.querySelectorAll('svg[role="group"]')
  const radar = charts[0]
  const triads = charts[1]
  const radarSwitch = screen.getByRole('button', { name: locale === 'ru' ? 'Радар' : 'Radar' })
  const triadSwitch = screen.getByRole('button', { name: locale === 'ru' ? 'Триады' : 'Triads' })
  expect(radarSwitch.getAttribute('aria-pressed')).toBe('true')
  expect(triads.closest('[hidden]')).toBeTruthy()
  expect(radar.querySelector('.hz-self circle')).toBeTruthy()
  expect(radar.querySelector('.hz-peer rect[transform^="rotate(45"]')).toBeTruthy()
  expect(radar.querySelectorAll('[data-axis]')).toHaveLength(10)
  expect(triads.querySelectorAll('[data-axis]')).toHaveLength(6)
  expect(triads.querySelector('[data-axis="ANT"]')?.textContent).toBe('PSY')
  expect(radar.querySelector('[data-axis="ANT"]')?.textContent).toBe('ANT')
  expect(container.textContent).toContain(messages.profileSections.triadDescriptions.ANT)
  expect(radar.querySelector('.hz-self circle[cx="180"][cy="180"]')).toBeTruthy()
  const selected = radar.querySelector('[aria-pressed="true"]')!
  fireEvent.keyDown(selected, { key: 'ArrowRight' })
  expect(document.activeElement).toBe(radar.querySelector('[aria-pressed="true"]'))
  expect(document.activeElement).not.toBe(selected)
  fireEvent.click(screen.getByRole('button', { name: locale === 'ru' ? 'Весь профиль' : 'Full profile' }))
  const selector = screen.getByText(locale === 'ru' ? 'Шкала радара' : 'Radar scale').closest('details')!
  selector.open = true
  expect(selector.querySelectorAll('button')).toHaveLength(27)
  expect(radar.querySelectorAll('[data-axis]')).toHaveLength(0)
  expect(radar.querySelectorAll('text')).toHaveLength(27)
  fireEvent.click(screen.getByRole('button', { name: /^ANT ·/ }))
  expect(selector.open).toBe(false)
  expect(document.activeElement).toBe(selector.querySelector('summary'))
  expect(radar.querySelector('.pair-active text')?.textContent).toBe('ANT')
  expect(container.textContent).toContain('65%')
  const table = container.querySelector('tbody')!
  expect(table.rows.length).toBe(27)
  expect(table.textContent).toContain('0%')
  expect(table.textContent).toContain('—')
  fireEvent.click(triadSwitch)
  expect(triadSwitch.getAttribute('aria-pressed')).toBe('true')
  expect(radar.closest('[hidden]')).toBeTruthy()
  expect(triads.closest('[hidden]')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: locale === 'ru' ? 'Светлая' : 'Light' }))
  expect(triads.querySelectorAll('[data-axis]')).toHaveLength(3)
  expect(triads.querySelectorAll('circle,polyline')).toHaveLength(0)
  expect(triads.closest('.pair-plot')?.querySelector('.pair-scores')?.textContent).toContain(
    locale === 'ru' ? 'Нет данных' : 'No data',
  )
  fireEvent.click(radarSwitch)
  expect(radar.querySelector('.pair-active text')?.textContent).toBe('ANT')
  fireEvent.click(triadSwitch)
  expect(triads.querySelectorAll('[data-axis]')).toHaveLength(3)
})
