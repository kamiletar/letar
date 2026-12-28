import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { snapshotResultReport } from '../_lib/report-pdf-snapshot'
import { ResultReport } from './result-report'

describe('Печатный отчёт', () => {
  it.each(['brief', 'full'] as const)('сохраняет дату и методику в печати и снимке скачиваемого PDF (%s)', (format) => {
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale="en" messages={en}>
          <ResultReport
            id="method-test"
            source="session"
            format={format}
            methodology={{ bankVersion: 3, scoringVersion: 2, calculatedAt: '2026-12-05T12:00:00.000Z' }}
            scores={{ PAR: 0 }}
            relevantCounts={{ PAR: 5 }}
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const report = document.getElementById('method-test')!
    expect(report.querySelector('[data-brief-trait], [data-brief-practice], [data-report-scale="PAR"] li')).toBeNull()
    expect(report).toHaveTextContent('0%')
    expect(report.querySelectorAll('[data-report-methodology]')).toHaveLength(1)
    const line = 'December 5, 2026 · Question bank 3 · Scoring 2'
    expect(report.querySelector('[data-report-methodology]')).toHaveTextContent(line)
    expect(JSON.stringify(snapshotResultReport(report)).split(line)).toHaveLength(2)
  })
  it.each(['ru', 'en'] as const)('%s: краткая версия содержит лидеров и одну практику без имени', (locale) => {
    const ruLocale = locale === 'ru'
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale={locale} messages={ruLocale ? ru : en}>
          <ResultReport
            id="brief-test"
            source="session"
            format="brief"
            scores={{ PAR: 70, OBC: 68, ANT: 60, SZD: 100 }}
            relevantCounts={{ PAR: 30, OBC: 20, ANT: 12, SZD: 1 }}
            subject="Личные данные для полного отчёта"
          />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const brief = document.getElementById('brief-test')!
    expect(brief).toHaveAttribute('data-report-format', 'brief')
    expect(brief.querySelectorAll('[data-brief-trait]')).toHaveLength(3)
    expect(brief.querySelectorAll('[data-brief-practice]')).toHaveLength(1)
    expect(brief).toHaveTextContent(ruLocale ? 'Ответов: 30' : 'Answers: 30')
    expect(brief).not.toHaveTextContent('Личные данные для полного отчёта')
    expect(brief.querySelector('[data-brief-trait="SZD"]')).toBeNull()
    expect(brief.querySelector('[data-report-summary-scale]')).toBeNull()
  })

  it.each(['ru', 'en'] as const)(
    '%s: все строки, расшифровки, практики и статичный радар, без личных выводов при отсутствии данных',
    (locale) => {
      render(
        <ChakraProvider value={defaultSystem}>
          <NextIntlClientProvider locale={locale} messages={locale === 'ru' ? ru : en}>
            <ResultReport
              id="report-test"
              scores={{
                INA: 0,
                HYI: 60,
                ASD: 90,
                PAR: 60,
                MAC: 47.123,
                SZD: 100,
                RES_PHYS: 0,
                RES_AFF: 73,
                SPEC_INT: 54,
              }}
              relevantCounts={{ INA: 2, HYI: 0, ASD: 7, PAR: 15, MAC: 10, SZD: 1, RES_PHYS: 10, RES_AFF: 15 }}
              source="cumulative"
            />
          </NextIntlClientProvider>
        </ChakraProvider>,
      )
      const report = document.getElementById('report-test')!
      expect(report.parentElement).toBe(document.body)
      const everydayRow = (code: string) => report.querySelector('[data-report-scale="' + code + '"]')
      expect(report.querySelector('[data-report-summary-scale="RES_PHYS"] td')).toHaveTextContent(/^PHY$/)
      expect(everydayRow('RES_PHYS')).toHaveTextContent('0%')
      expect(everydayRow('RES_PHYS')?.querySelector('h4')).toBeNull()
      expect(everydayRow('RES_AFF')?.textContent).toContain((locale === 'ru' ? ru : en).resultReport.context + ' ')
      expect(everydayRow('RES_AFF')).toHaveTextContent('73%')
      expect(everydayRow('SPEC_INT')).toHaveTextContent((locale === 'ru' ? ru : en).resultReport.noData)
      expect(everydayRow('SPEC_INT')).not.toHaveTextContent('54%')
      const sections = [...report.querySelectorAll('[data-report-section]')]
      expect(sections.map((section) => section.getAttribute('data-report-section'))).toEqual([
        'character',
        'neurodivergence',
        'triads',
        'states',
        'other',
        'everyday',
      ])
      expect(
        new Set(
          [...report.querySelectorAll('[data-report-summary-scale]')].map((row) =>
            row.getAttribute('data-report-summary-scale')
          ),
        ).size,
      ).toBe(30)
      expect(sections[0].querySelector('tbody tr')?.getAttribute('data-report-summary-scale')).toBe('PAR')
      const szd = sections[0].querySelector('[data-report-summary-scale="SZD"]')!
      expect(szd.querySelector('td:nth-child(2)')).not.toHaveTextContent(/^\d+\./)
      expect(szd).toHaveTextContent('100%')
      expect(report.querySelector('[data-report-scale="SZD"] li')).not.toBeNull()
      expect(report.querySelector('[data-report-scale="SZD"]')).toHaveTextContent(
        (locale === 'ru' ? ru : en).profileDetails.lowConfidenceNote,
      )
      const neuro = sections[1]
      expect(neuro.querySelector('[data-report-summary-scale="INA"]')?.textContent)
        .toContain(locale === 'ru' ? 'Недостаточно' : 'Insufficient')
      expect(neuro.querySelector('[data-report-summary-scale="HYI"]')?.textContent)
        .toContain(locale === 'ru' ? 'Нет данных' : 'No data')
      expect(neuro.querySelector('[data-report-summary-scale="ASD"]')?.textContent).toContain('90%')
      expect(neuro.textContent).toContain('AuDHD')
      const triads = [...sections[2].querySelectorAll('[data-report-summary-scale]')]
      expect(triads.map((row) => row.getAttribute('data-report-summary-scale')))
        .toEqual(['MAC', 'HUM', 'KAN', 'FAI', 'NAR', 'ANT', 'SAD', 'MAS'])
      expect(triads[0].textContent).toContain((locale === 'ru' ? ru : en).profileSections.triadDescriptions.MAC)
      const score = locale === 'ru' ? '47,1%' : '47.1%'
      expect(triads[0]).toHaveTextContent(score)
      expect(report.querySelector('[data-report-scale="MAC"] h3')).toHaveTextContent(score)
      expect(report.querySelector('.report-cover')).toHaveTextContent(
        locale === 'ru' ? /это доля возможных баллов/i : /share of the possible points/i,
      )
      const radar = report.querySelector('svg.report-radar')!
      expect([...radar.querySelectorAll('path.radar-sector-arc')].map((arc) => arc.getAttribute('data-radar-sector')))
        .toEqual(['character', 'neurodivergence', 'triads', 'states', 'other', 'everyday'])
      const codes = [...radar.querySelectorAll('.report-axis')].map((axis) => axis.textContent)
      expect(codes).toHaveLength(30)
      expect(new Set(codes).size).toBe(30)
      expect(codes.slice(10, 14)).toEqual(['INA', 'HYI', 'ASD', 'HUM'])
      const ina = report.querySelector('[data-report-scale="INA"]')!
      expect(ina.textContent).toContain('0%')
      expect(ina.querySelectorAll('li')).toHaveLength(0)
      expect(ina).toHaveTextContent(locale === 'ru' ? 'Ответов: 2' : 'Answers: 2')
      expect(report.querySelector('[data-report-scale="MAC"] li')).not.toBeNull()
      expect(report.querySelector('[data-report-scale="HYI"] li')).toBeNull()
      expect(screen.getByRole('img', { hidden: true, name: locale === 'ru' ? 'Радар профиля' : 'Profile radar' }))
        .toBeTruthy()
      expect(report.textContent).not.toMatch(/resultReport\./)
      expect(report.querySelector('.report-brand')).toHaveTextContent(
        (locale === 'ru' ? ru : en).resultReport.source.cumulative,
      )

      const excluded = document.createElement('p')
      excluded.setAttribute('data-print-hide', '')
      excluded.textContent = 'Служебная заметка'
      report.append(excluded)
      const snapshot = snapshotResultReport(report)
      const serialized = JSON.stringify(snapshot)
      expect(snapshot.title).toBe((locale === 'ru' ? ru : en).resultReport.title)
      expect(serialized).toContain(score)
      expect(serialized).toContain(locale === 'ru' ? 'Нет данных' : 'No data')
      expect(serialized).toContain('"viewBox":"0 0 420 420"')
      expect(serialized).toContain('"data-radar-sector":"triads"')
      expect(serialized).toContain('"data-radar-sector":"everyday"')
      expect(serialized).not.toContain(excluded.textContent)
      excluded.remove()
    },
  )
})
