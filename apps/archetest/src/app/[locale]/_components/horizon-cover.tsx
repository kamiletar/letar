import type { ReactNode, Ref } from 'react'

interface HorizonCoverProps {
  variant: 'solo' | 'pair'
  eyebrow: ReactNode
  title: ReactNode
  intro?: ReactNode
  children?: ReactNode
  compactTitle?: boolean
  id?: string
  headingRef?: Ref<HTMLHeadingElement>
  headingLabel?: string
}

/** Панорама декоративная. Имя, вводный текст и действия остаются обычным HTML. */
export function HorizonCover({
  variant,
  eyebrow,
  title,
  intro,
  children,
  compactTitle,
  id,
  headingRef,
  headingLabel,
}: HorizonCoverProps) {
  return (
    <div className="hz-panorama" data-horizon="night" data-cover={variant}>
      <div className="hz-wrap">
        <div className="hz-kicker">{eyebrow}</div>
        <h1
          className={compactTitle ? 'hz-cover hz-cover-compact' : 'hz-cover'}
          id={id}
          ref={headingRef}
          aria-label={headingLabel}
          tabIndex={id || headingRef ? -1 : undefined}
        >
          {title}
        </h1>
        {intro && <div className="hz-lead">{intro}</div>}
        {children && <div className="hz-row">{children}</div>}
      </div>
    </div>
  )
}
