'use client'

import { type DemoLocale, getDemoLocale } from '@/lib/demo-copy'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { FormI18nProvider } from '@letar/forms'
import { useSearchParams } from 'next/navigation'
import { createContext, type ReactNode, Suspense, useContext } from 'react'

const DemoLocaleContext = createContext<DemoLocale>('en')

export function useDemoLocale(): DemoLocale {
  return useContext(DemoLocaleContext)
}

function DemoLocaleScope({ children }: { children: ReactNode }) {
  const locale = getDemoLocale(useSearchParams().get('lang'))
  return (
    <DemoLocaleContext.Provider value={locale}>
      <ChakraProvider value={defaultSystem}>
        <FormI18nProvider locale={locale}>
          <div lang={locale}>{children}</div>
        </FormI18nProvider>
      </ChakraProvider>
    </DemoLocaleContext.Provider>
  )
}

export function DemoLocaleProvider({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <DemoLocaleScope>{children}</DemoLocaleScope>
    </Suspense>
  )
}
