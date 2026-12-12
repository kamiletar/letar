'use client'

import { Table, Text } from '@chakra-ui/react'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'

export function ScaleTableScrollArea(
  { headingId, hint, children }: { headingId: string; hint: string; children: ReactNode },
) {
  const regionRef = useRef<HTMLDivElement>(null)
  const hintId = useId()
  const [hasOverflow, setHasOverflow] = useState(false)

  useEffect(() => {
    const region = regionRef.current
    if (!region) { return }
    const observer = new ResizeObserver(() => setHasOverflow(region.scrollWidth > region.clientWidth))
    observer.observe(region)
    const table = region.querySelector('table')
    if (table) { observer.observe(table) }
    return () => observer.disconnect()
  }, [])

  return (
    <>
      {hasOverflow && <Text id={hintId} color="fg.muted" fontSize="sm">{hint}</Text>}
      <Table.ScrollArea
        ref={regionRef}
        role="region"
        aria-labelledby={headingId}
        aria-describedby={hasOverflow ? hintId : undefined}
        tabIndex={0}
        w="100%"
        borderWidth="1px"
        borderColor="border"
        borderRadius="md"
        _focusVisible={{ outline: '2px solid', outlineColor: 'brand.focusRing', outlineOffset: '-2px' }}
      >
        {children}
      </Table.ScrollArea>
    </>
  )
}
