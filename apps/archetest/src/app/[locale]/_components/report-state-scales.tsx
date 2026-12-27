'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useId } from 'react'
import { LuChevronDown } from 'react-icons/lu'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { formatProfilePercent, getProfileDefinitionKey } from '../_lib/profile-sections'

interface StateScale {
  code: PersonalityTypeCode
  label: string
  value: number | null
  comparison: number | null
  answered?: number | null
}

interface ReportStateScalesProps {
  scales: readonly StateScale[]
  title: string
  comparisonTitle?: string
  hasComparison: boolean
  selectedCode?: string
  onSelect: (code: string) => void
  onRead?: (code: PersonalityTypeCode) => React.ReactNode
}

export function ReportStateScales(
  { scales, title, comparisonTitle, hasComparison, selectedCode, onSelect, onRead }: ReportStateScalesProps,
) {
  const locale = useLocale()
  const t = useTranslations('profileSections')
  const radar = useTranslations('radar')
  const id = useId()
  const hasValues = scales.some(({ value, comparison }) => value !== null || comparison !== null)
  const percent = (value: number | null) => value === null ? t('noData') : formatProfilePercent(value, locale)

  return (
    <div className="result-state-scales">
      {!hasValues && <p className="hz-note">{radar('emptySection')}</p>}
      <div className="result-state-list">
        {scales.map(({ code, label, value, comparison, answered }) => {
          const selected = code === selectedCode
          const descriptionId = `${id}-${code}`
          const measured = value !== null || comparison !== null
          return (
            <div key={code} className="result-state-scale hz-panel">
              <button
                type="button"
                className="result-state-button"
                data-state-scale={code}
                aria-pressed={selected}
                aria-controls={descriptionId}
                onClick={() => onSelect(code)}
              >
                {label}
                <LuChevronDown aria-hidden />
              </button>
              {measured && (
                <>
                  <div className="result-state-values">
                    <span className="result-state-value hz-self">
                      {hasComparison && <span className="hz-series hz-self">{title}</span>}
                      <span className="hz-score">{percent(value)}</span>
                    </span>
                    {hasComparison && (
                      <span className="result-state-value hz-peer">
                        <span className="hz-series hz-peer">{comparisonTitle}</span>
                        <span className="hz-score">{percent(comparison)}</span>
                      </span>
                    )}
                  </div>
                  <div aria-hidden="true">
                    <div className="result-state-track" data-comparison={hasComparison || undefined}>
                      {value !== null && (
                        <span className="result-state-marker hz-self" style={{ insetInlineStart: `${value}%` }} />
                      )}
                      {comparison !== null && (
                        <span className="result-state-marker hz-peer" style={{ insetInlineStart: `${comparison}%` }} />
                      )}
                    </div>
                    <div className="result-state-domain hz-note">
                      <span>0%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </>
              )}
              {hasValues && !measured && <p className="hz-note">{t('noData')}</p>}
              <div id={descriptionId} className="result-state-description" aria-live="polite">
                {selected && (
                  <>
                    <p className="hz-copy">{t(getProfileDefinitionKey(code))}</p>
                    {typeof answered === 'number' && answered > 0 && (
                      <p className="hz-note">{t('answered', { count: answered })}</p>
                    )}
                    {onRead?.(code)}
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
