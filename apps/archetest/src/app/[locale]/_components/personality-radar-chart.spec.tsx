import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, fireEvent, render } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { cloneElement, isValidElement, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import ruMessages from '../../../../messages/ru.json'
import { buildResultReport } from '../_lib/result-report'
import { PersonalityRadarChart } from './personality-radar-chart'

vi.mock('@/app/_hooks/use-psychologist', () => ({ useShowClinicalNames: () => false }))

// jsdom не меряет размеры: ResponsiveContainer отдал бы 0×0 и диаграмма не отрисовалась бы.
// Подменяем его на фиксированный размер, остальной recharts — настоящий.
vi.mock('recharts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('recharts')>()
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) =>
      isValidElement(children)
        ? cloneElement(children as React.ReactElement<{ width: number; height: number }>, { width: 400, height: 400 })
        : null,
  }
})

const data = [
  { type: 'PAR', label: 'Бдительный Страж', value: 55 },
  { type: 'SZD', label: 'Отшельник', value: 20 },
  { type: 'OBC', label: 'Архитектор', value: 70 },
]

function renderChart() {
  return render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={ruMessages}>
        <PersonalityRadarChart data={data} title="Профиль" color="currentColor" />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
}

describe('PersonalityRadarChart: расшифровка сокращений', () => {
  it.each([1, 2])('рисует круговую сетку и нулевую точку при %s оси в истории', (count) => {
    const { container, getByRole } = render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={ruMessages}>
          <PersonalityRadarChart
            data={[{ ...data[0], value: 0 }, data[1]].slice(0, count)}
            title="Профиль"
            color="currentColor"
            onScaleSelect={() => {}}
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    expect(getByRole('button', { name: data[0].label })).toHaveTextContent('0%')
    expect(container.querySelectorAll('[role="button"][data-radar-scale]')).toHaveLength(count)
    expect(container.querySelector('.recharts-polar-grid-concentric-circle')).toBeInTheDocument()
    expect(container.querySelectorAll('.recharts-radar-dot')).toHaveLength(count)
  })

  it('показывает все коды с именами и покрытием, не подменяя отсутствие данных нулём', () => {
    const rows = buildResultReport({ locale: 'ru', scores: { PAR: 0, MAC: 95 }, relevantCounts: { PAR: 2, MAC: 0 } })
    const { container } = render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={ruMessages}>
          <PersonalityRadarChart
            data={rows.map((row) => ({
              type: row.code,
              label: row.label,
              clinicalLabel: 'Скрытый клинический ярлык',
              value: row.score,
              answered: row.answered,
            }))}
            title="Профиль"
            color="currentColor"
            showCoverage
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const legend = container.querySelector('[data-scope="collapsible"][data-part="root"]')!
    const items = [...legend.querySelectorAll('li[data-radar-scale]')]
    expect(new Set(items.map((item) => item.getAttribute('data-radar-scale'))).size).toBe(27)
    expect(legend).not.toHaveTextContent('Скрытый клинический ярлык')
    expect(legend.querySelector('[data-radar-scale="PAR"]')).toHaveTextContent(/0%.*Ответов: 2/)
    expect(legend.querySelector('[data-radar-scale="MAC"]')).toHaveTextContent(/Нет данных.*Ответов: 0/)
    const macTitle = [...container.querySelectorAll('svg title')].find((item) => item.textContent?.startsWith('MAC'))
    expect(macTitle).toHaveTextContent('Нет данных')
    expect(container.querySelectorAll('.recharts-radar-dot')).toHaveLength(1)
    expect(container.querySelector('.recharts-polar-grid-concentric-circle')).toBeInTheDocument()
  })

  it('группирует оси в порядке отчёта и связывает сравнение по коду, даже когда порядок расходится', () => {
    const axes = [
      { type: 'MAC', label: 'Гроссмейстер', value: 50 },
      { type: 'ASD', label: 'Инженер', value: 25 },
      ...data,
      { type: 'NAR', label: 'Факел', value: 10 },
      { type: 'HON', label: 'Весы', value: 72 },
    ]
    const comparison = axes.map((item) => ({ ...item, value: item.type === 'MAC' ? 97 : 2 })).reverse()
    const onScaleSelect = vi.fn()
    const { container, getByRole } = render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={ruMessages}>
          <PersonalityRadarChart
            data={axes}
            comparisonData={comparison}
            title="Профиль"
            comparisonTitle="Сравнение"
            color="currentColor"
            onScaleSelect={onScaleSelect}
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const order = (selector: string) =>
      [...container.querySelectorAll(selector)].map((el) => el.getAttribute('data-radar-sector'))
    const expected = ['character', 'neurodivergence', 'triads', 'other']
    expect(order('path.radar-sector-arc')).toEqual(expected)
    expect(order('.radar-sector-legend li')).toEqual(expected)
    expect(container.querySelector('.radar-sector-legend li')?.getAttribute('title')).toBe('PAR, SZD, NAR, OBC')
    const axis = getByRole('button', { name: 'Гроссмейстер' })
    fireEvent.keyDown(axis, { key: 'Enter' })
    expect(onScaleSelect).toHaveBeenCalledWith('MAC')
    expect(container.querySelector('[data-scope="collapsible"][data-part="root"]')?.textContent).toContain(
      'Гроссмейстер50%⌀ 97',
    )
  })

  it('в отчёте Tab останавливается на выбранной оси, стрелки переходят по кругу', () => {
    const onScaleSelect = vi.fn()
    const { container, getByRole } = render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={ruMessages}>
          <PersonalityRadarChart
            data={data}
            title="Профиль"
            color="currentColor"
            selectedCode="PAR"
            onScaleSelect={onScaleSelect}
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const selected = getByRole('button', { name: data[0].label })
    expect(container.querySelectorAll('[data-radar-scale][tabindex="0"]')).toHaveLength(1)
    fireEvent.keyDown(selected, { key: 'ArrowLeft' })
    expect(getByRole('button', { name: data[2].label })).toHaveFocus()
    expect(onScaleSelect).toHaveBeenCalledWith('OBC')
  })

  it('черты идут по убыванию балла, состояния (BAR/DPR) — отдельной группой', () => {
    const { container } = render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={ruMessages}>
          <PersonalityRadarChart
            data={[...data, { type: 'DPR', label: 'Философ', value: 36 }, { type: 'BAR', label: 'Маятник', value: 46 }]}
            title="Профиль"
            color="currentColor"
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const legend = container.querySelector('[data-scope="collapsible"][data-part="root"]')
    expect(legend).toBeTruthy()
    const text = legend?.textContent ?? ''
    const at = (s: string) => text.indexOf(s)

    // Черты: Архитектор 70 → Бдительный Страж 55 → Отшельник 20
    expect(at('Архитектор')).toBeGreaterThan(at('Черты'))
    expect(at('Бдительный Страж')).toBeGreaterThan(at('Архитектор'))
    expect(at('Отшельник')).toBeGreaterThan(at('Бдительный Страж'))
    // Состояния — после всех черт, тоже по убыванию: Маятник 46 → Философ 36
    expect(at('Состояния')).toBeGreaterThan(at('Отшельник'))
    expect(at('Маятник')).toBeGreaterThan(at('Состояния'))
    expect(at('Философ')).toBeGreaterThan(at('Маятник'))
  })

  it('шкалы с малым числом ответов — отдельным списком между чертами и состояниями', () => {
    const { container } = render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={ruMessages}>
          <PersonalityRadarChart
            data={[...data, { type: 'BAR', label: 'Маятник', value: 46 }]}
            confidence={{ OBC: 'low' }}
            title="Профиль"
            color="currentColor"
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const legend = container.querySelector('[data-scope="collapsible"][data-part="root"]')
    const text = legend?.textContent ?? ''
    const at = (s: string) => text.indexOf(s)
    const uncertainTitle = ruMessages.radar.lowConfidence

    // Надёжные (Бдительный Страж 55 → Отшельник 20) → «Мало ответов» (Архитектор 70, хоть и выше) → состояния
    expect(at('Отшельник')).toBeGreaterThan(at('Бдительный Страж'))
    expect(at(uncertainTitle)).toBeGreaterThan(at('Отшельник'))
    expect(at('Архитектор')).toBeGreaterThan(at(uncertainTitle))
    expect(at('Состояния')).toBeGreaterThan(at('Архитектор'))
    expect(at('Маятник')).toBeGreaterThan(at('Состояния'))
  })

  it('без шкал с малым числом ответов третьего списка нет', () => {
    const { container } = renderChart()
    const legend = container.querySelector('[data-scope="collapsible"][data-part="root"]')
    expect(legend?.textContent).not.toContain(ruMessages.radar.lowConfidence)
  })

  it('без состояний заголовка «Состояния» нет', () => {
    const { container } = renderChart()
    const legend = container.querySelector('[data-scope="collapsible"][data-part="root"]')
    expect(legend?.textContent).not.toContain('Состояния')
  })
})

describe('PersonalityRadarChart: доступ с клавиатуры', () => {
  it('поверхность диаграммы фокусируется по Tab (accessibilityLayer)', () => {
    const { container } = renderChart()
    const surface = container.querySelector('.recharts-surface')
    expect(surface).toBeTruthy()
    expect(surface?.getAttribute('tabindex')).toBe('0')
    expect(surface?.getAttribute('role')).toBe('application')
  })

  it('стрелка вправо открывает тултип оси', async () => {
    const { container } = renderChart()
    const surface = container.querySelector('.recharts-surface') as SVGElement
    await act(async () => {
      surface.focus()
      fireEvent.keyDown(surface, { key: 'ArrowRight' })
    })
    expect(container.querySelector('.recharts-tooltip-wrapper')?.textContent ?? '').toMatch(
      /Бдительный Страж|Отшельник|Архитектор/,
    )
  })
})
