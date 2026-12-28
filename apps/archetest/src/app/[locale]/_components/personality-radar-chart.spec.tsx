import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, fireEvent, render, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { cloneElement, isValidElement, type ReactNode, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import ruMessages from '../../../../messages/ru.json'
import { RESULT_SECTIONS } from '../_lib/profile-sections'
import { buildResultReport } from '../_lib/result-report'
import { PersonalityRadarChart } from './personality-radar-chart'
import { ReportCharts } from './report-charts'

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
    expect(new Set(items.map((item) => item.getAttribute('data-radar-scale'))).size).toBe(30)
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

describe('ReportCharts: разделы радара', () => {
  function TestReport({ measuredStates }: { measuredStates: boolean }) {
    const [active, setActive] = useState('PAR')
    const [section, setSection] = useState<'all' | typeof RESULT_SECTIONS[number]['title']>('all')
    const scores = { PAR: 54, INA: 0, ASD: 36, MAC: 95, NAR: 30, BAR: 0 }
    const relevantCounts = { PAR: 4, INA: 5, ASD: 4, MAC: 0, NAR: 5, HYI: 0, BAR: measuredStates ? 5 : 0 }
    const data = buildResultReport({ locale: 'ru', scores, relevantCounts }).map((row) => ({
      type: row.code,
      label: row.label,
      value: row.score,
      answered: row.answered,
    }))
    const peerValues: Partial<Record<string, number>> = {
      PAR: 77,
      HYI: 67,
      INA: 0,
      NAR: 90,
      ...(measuredStates && { BAR: 0, DPR: 47.8 }),
    }
    const comparisonData = data.map((row) => ({ ...row, value: peerValues[row.type] ?? null })).reverse()
    return (
      <ReportCharts
        radar={{ data, comparisonData, title: 'Профиль', comparisonTitle: 'Сравнение', color: 'currentColor' }}
        scores={scores}
        relevantCounts={relevantCounts}
        active={active}
        onSelect={setActive}
        section={section}
        onSectionChange={setSection}
        demo
      />
    )
  }

  function renderReport(measuredStates = false) {
    const { container, ...queries } = render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="ru" messages={ruMessages}>
          <TestReport measuredStates={measuredStates} />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const radar = queries.getByRole('region', { name: 'Радар' })
    const axes = () =>
      [...radar.querySelectorAll<SVGElement>('text[data-radar-scale]')].map((el) => el.dataset.radarScale)
    const scaleSelect = within(radar).getByRole<HTMLSelectElement>('combobox', { name: 'Выберите шкалу' })
    const reading = radar.querySelector('[data-result-reading]')!
    return { container, radar, axes, scaleSelect, reading, ...queries }
  }

  it('сохраняет порядок общей карты и ограничивает оси и список выбранным разделом', () => {
    const { radar, axes, scaleSelect, getByRole } = renderReport()
    const filter = within(radar).getByRole('group', { name: 'Раздел радара' })
    const all = within(filter).getByRole('button', { name: 'Все шкалы', pressed: true })
    const allAxes = axes()
    expect(allAxes).toHaveLength(30)
    for (const label of radar.querySelectorAll('text[data-radar-scale]')) {
      expect(label.lastChild?.textContent?.length).toBeLessThanOrEqual(3)
    }
    expect(scaleSelect.querySelector('option[value="RES_PHYS"]')).toHaveTextContent('PHY · Физическая броня')
    for (const { title, codes } of RESULT_SECTIONS) {
      if (title === 'states') { continue }
      const name = title === 'triads' ? ruMessages.radar.triadScales : ruMessages.profileSections[title]
      const button = within(filter).getByRole('button', { name, exact: true })
      fireEvent.click(button)
      expect(button).toHaveAttribute('aria-pressed', 'true')
      const expected = allAxes.filter((code) => codes.some((allowed) => code === allowed))
      expect(axes()).toEqual(expected)
      expect([...scaleSelect.options].map((option) => option.value)).toEqual(expect.arrayContaining(expected))
      expect(scaleSelect.options).toHaveLength(expected.length)
      expect(expected).toContain(scaleSelect.value)
    }
    const view = within(getByRole('group', { name: 'Вид графика' }))
    fireEvent.click(view.getByRole('button', { name: 'Триады', exact: true, pressed: false }))
    expect(radar).not.toBeVisible()
    expect(filter).not.toBeVisible()
    expect(radar.querySelector('.recharts-wrapper')).not.toBeInTheDocument()
    fireEvent.click(view.getByRole('button', { name: 'Радар', pressed: false }))
    expect(radar).toBeVisible()
    expect(within(filter).getByRole('button', { name: ruMessages.profileSections.everyday, pressed: true }))
      .toBeVisible()
    fireEvent.click(all)
    expect(axes()).toEqual(allAxes)
  })

  it('различает ноль и пропуск в обеих сериях и сообщает о пустом разделе', () => {
    const { radar, reading, scaleSelect } = renderReport()
    const filter = within(radar).getByRole('group', { name: 'Раздел радара' })
    fireEvent.click(within(filter).getByRole('button', { name: 'Нейроотличия' }))
    fireEvent.click(radar.querySelector('text[data-radar-scale="INA"]')!)
    expect(scaleSelect).toHaveValue('INA')
    expect(reading.querySelector('.hz-self')).toHaveTextContent('0%')
    expect(reading.querySelector('.hz-peer')).toHaveTextContent('0%')
    expect(radar.querySelectorAll('.recharts-radar-dot')).toHaveLength(2)
    expect(radar.querySelectorAll('.recharts-radar-dots rect')).toHaveLength(2)
    const hyi = radar.querySelector('text[data-radar-scale="HYI"]')!
    fireEvent.keyDown(hyi, { key: 'Enter' })
    expect(scaleSelect).toHaveValue('HYI')
    expect(reading.querySelector('.hz-self')).toHaveTextContent('Нет данных')
    expect(reading.querySelector('.hz-peer')).toHaveTextContent('67%')
    fireEvent.click(within(filter).getByRole('button', { name: 'Состояния' }))
    expect(within(radar).getByText('По этому разделу пока нет данных.')).toBeVisible()
    expect(radar.querySelectorAll('.result-state-track, .result-series, .recharts-wrapper')).toHaveLength(0)
    expect(within(radar).queryByRole('combobox')).not.toBeInTheDocument()
    const stateButtons = [...radar.querySelectorAll('button[data-state-scale]')]
    expect(stateButtons.map((button) => button.getAttribute('data-state-scale'))).toEqual(['BAR', 'DPR'])
    const depression = stateButtons[1]
    fireEvent.click(depression)
    expect(depression).toHaveAttribute('aria-pressed', 'true')
    expect(document.getElementById(depression.getAttribute('aria-controls')!)).toHaveTextContent(
      ruMessages.profileSections.otherDescriptions.DPR,
    )
  })

  it('показывает горизонтальные шкалы с точными значениями и отдельными отметками обеих серий', () => {
    const { radar } = renderReport(true)
    const filter = within(radar).getByRole('group', { name: 'Раздел радара' })
    fireEvent.click(within(filter).getByRole('button', { name: 'Состояния' }))
    expect(radar.querySelector('.recharts-wrapper')).not.toBeInTheDocument()
    expect(within(radar).queryByRole('combobox')).not.toBeInTheDocument()
    const tracks = [...radar.querySelectorAll('.result-state-track')]
    expect(tracks).toHaveLength(2)
    expect(tracks[0].querySelector('.result-state-marker.hz-self')).toHaveStyle({ insetInlineStart: '0%' })
    expect(tracks[0].querySelector('.result-state-marker.hz-peer')).toHaveStyle({ insetInlineStart: '0%' })
    expect(tracks[1].querySelector('.result-state-marker.hz-self')).not.toBeInTheDocument()
    expect(tracks[1].querySelector('.result-state-marker.hz-peer')).toHaveStyle({ insetInlineStart: '47.8%' })
    expect(within(radar).getByText('47,8%')).toBeVisible()
    expect(within(radar).getByText('Нет данных')).toBeVisible()
  })
})
