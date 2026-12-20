import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, expect, it, vi } from 'vitest'
import ru from '../../../../messages/ru.json'
import type { Point } from './model'
import { SharedReport } from './shared-report'
vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
})
it('связывает рекомендацию с осями в обе стороны, меняет сценарий и пересчитывает вывод при обновлении', () => {
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    fn()
    return 1
  })
  Element.prototype.scrollIntoView = vi.fn()
  const mine: Point[] = [{ code: 'AVD', score: 83 }, { code: 'FAI', score: 66 }]
  const display = (other: Point[]) => (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={ru}>
        <SharedReport kind="work" mine={mine} other={other} name="Алекс" host={false} />
      </NextIntlClientProvider>
    </ChakraProvider>
  )
  const view = render(display([{ code: 'DIR', score: 85 }, { code: 'MAC', score: 64 }]))
  expect(screen.getByRole('heading', { name: 'Когда после замечаний нет ответа' })).toBeTruthy()
  expect(screen.getByText(/комментарии к черновику/)).toBeTruthy()
  fireEvent.click(screen.getByText('В паре'))
  expect(screen.getByRole('heading', { name: 'Когда прямой вопрос встречает тишину' })).toBeTruthy()
  expect(screen.getByText(/Вчера за ужином/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Показать на графиках/ }))
  const radar = document.querySelector('svg[aria-label="Радар"]')!
  expect(radar.querySelector('[data-axis="DIR"]')).toBeTruthy()
  fireEvent.click(document.querySelector('svg[aria-label="Триады"] [data-axis="FAI"]')!)
  fireEvent.click(
    within(document.getElementById('charts')!).getAllByRole('button', { name: /Когда доверие опережает/ })[0],
  )
  expect(document.activeElement?.id).toBe('interaction')
  expect(screen.getByRole('heading', { name: 'Когда доверие опережает договорённость' })).toBeTruthy()
  view.rerender(display([{ code: 'AVD', score: 77 }]))
  expect(screen.queryByText('Когда доверие опережает договорённость')).toBeNull()
  expect(screen.getByRole('heading', { name: 'Когда оба ждут первого шага' })).toBeTruthy()
})
