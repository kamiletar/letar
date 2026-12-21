import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import type { Point } from './model'
import { SharedReport } from './shared-report'
vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
})
it('даёт проверить оси для примера, вернуться в раскрытую ситуацию и отделяет общие советы от личных', async () => {
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => setTimeout(fn, 0))
  Element.prototype.scrollIntoView = vi.fn()
  const person: Point[] = [{ code: 'AVD', score: 75 }]
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={ru}>
        <SharedReport kind="couple" mine={person} other={person} name="Мира" host />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  const pause = document.querySelector('#guide-pause')!
  fireEvent.click(pause)
  const guide = within(pause.parentElement!)
  expect(guide.getByText('Мира')).toBeTruthy()
  fireEvent.click(guide.getByRole('button', { name: /AVD/ }))
  await waitFor(() => expect(document.activeElement?.id).toBe('charts'))
  fireEvent.click(screen.getByRole('button', { name: /Вернуться к примеру/ }))
  await waitFor(() => expect(document.activeElement).toBe(pause))
  expect(pause.closest('details')?.open).toBe(true)
  fireEvent.click(document.querySelector('#guide-focus')!)
  const focus = within(document.querySelector('#guide-focus')!.parentElement!)
  expect(focus.getByText(/Общий пример/)).toBeTruthy()
  expect(focus.queryByRole('button', { name: /AVD/ })).toBeNull()
})

it('связывает рекомендацию с осями в обе стороны, меняет сценарий и пересчитывает вывод при обновлении', async () => {
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    return setTimeout(fn, 0)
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
  const title = screen.getByRole('heading', { level: 1, name: /Вы и Алекс/ })
  expect(title.textContent).toBe('Вы и Алекс')
  expect(title.closest('[data-horizon="auto"]')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Весь профиль' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('button', { name: /Что сказать/ }).closest('[data-cover="pair"]')).toBeTruthy()
  expect(document.querySelector('.hz-voice.hz-peer')?.textContent).toContain('Вижу замечания')
  expect(document.querySelector('.hz-voice.hz-self')?.textContent).toContain('Остальное подходит')
  fireEvent.click(screen.getByRole('button', { name: /Читать разбор/ }))
  await waitFor(() => expect(document.activeElement?.id).toBe('interaction'))
  fireEvent.click(screen.getByRole('button', { name: /Что сказать/ }))
  await waitFor(() => expect(document.activeElement?.id).toBe('words'))
  expect(document.activeElement?.getAttribute('data-horizon')).toBe('chapter')
  expect(document.activeElement?.textContent).toContain('Подтвердите получение')
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  const practice = within(document.getElementById('words')!)
  fireEvent.click(practice.getAllByRole('button', { name: /Скопировать/ })[0])
  expect(await practice.findByRole('status')).toBeTruthy()
  expect(writeText).toHaveBeenCalledWith('Вижу замечания. К трём пришлю вариант и отмечу спорное место')
  fireEvent.click(screen.getByRole('button', { name: /Радар и триады/ }))
  await waitFor(() => expect(document.activeElement?.id).toBe('charts'))
  expect(screen.getByRole('heading', { name: 'Когда после замечаний нет ответа' })).toBeTruthy()
  expect(practice.getByText(/комментарии к черновику/)).toBeTruthy()
  fireEvent.click(screen.getByText('В паре'))
  expect(screen.getByRole('heading', { name: 'Когда прямой вопрос встречает тишину' })).toBeTruthy()
  expect(practice.getByText(/Вчера за ужином/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Показать эти шкалы/ }))
  await waitFor(() => expect(document.activeElement?.id).toBe('charts'))
  const scale = screen.getByText('Шкала радара').closest('details')!
  expect(scale.querySelector('summary')?.textContent).toContain('AVD')
  expect([...scale.querySelectorAll('button')].some((option) => option.textContent?.startsWith('DIR ·'))).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Триады' }))
  fireEvent.click(document.querySelector('svg[aria-label="Триады"] [data-axis="FAI"]')!)
  fireEvent.click(
    within(document.getElementById('charts')!).getAllByRole('button', { name: /Когда доверие опережает/ })[0],
  )
  await waitFor(() => expect(document.activeElement?.id).toBe('interaction'))
  expect(screen.getByRole('heading', { name: 'Когда доверие опережает договорённость' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Триады' }).getAttribute('aria-pressed')).toBe('true')
  view.rerender(display([{ code: 'AVD', score: 77 }]))
  expect(screen.queryByText('Когда доверие опережает договорённость')).toBeNull()
  expect(screen.getByRole('heading', { name: 'Когда оба ждут первого шага' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Характер' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('button', { name: /^AVD ·/ }).getAttribute('aria-pressed')).toBe('true')
})

it('без измерений нет выдуманных реплик, графиков и практики, остаётся путь к тесту', () => {
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="en" messages={en}>
        <SharedReport kind="friends" mine={[]} other={[]} name="Sam" host />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  expect(screen.getByRole('heading', { level: 1, name: /You and Sam/ })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Continue the main test' }).getAttribute('href')).toBe('/test')
  expect(screen.queryByRole('button', { name: /Radar and triads/ })).toBeNull()
  expect(document.querySelector('#words, #charts, .hz-voice')).toBeNull()
})

it('не выдаёт упоминание чужого сигнала «стоп» за предложенную реплику', () => {
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={ru}>
        <SharedReport
          kind="friends"
          mine={[{ code: 'SAD', score: 75 }]}
          other={[{ code: 'SAD', score: 10 }]}
          name="Алекс"
          host
        />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  expect(document.querySelector('.hz-voice.hz-self')?.textContent).toContain('сразу смените тему')
  expect(document.querySelector('.hz-voice.hz-peer')?.textContent).toContain('Про это шутить не хочу')
  const steps = within(document.querySelector<HTMLElement>('#words > .hz-spread')!)
  expect(steps.getAllByRole('button', { name: /Скопировать/ })).toHaveLength(1)
})
