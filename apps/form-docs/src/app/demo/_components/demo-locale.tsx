'use client'

import { type DemoLocale, getDemoLocale } from '@/lib/demo-copy'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { FormI18nProvider } from '@letar/forms'
import { useSearchParams } from 'next/navigation'
import { createContext, type ReactNode, Suspense, useContext, useSyncExternalStore } from 'react'

const DemoLocaleContext = createContext<DemoLocale>('en')
const subscribeToHydration = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

export function useDemoLocale(): DemoLocale {
  return useContext(DemoLocaleContext)
}

function DemoLocaleScope({ children }: { children: ReactNode }) {
  const locale = getDemoLocale(useSearchParams().get('lang'))
  const ready = useSyncExternalStore(subscribeToHydration, getClientSnapshot, getServerSnapshot)

  if (!ready) {
    return <div lang={locale} role="status">{locale === 'ru' ? 'Загрузка примера…' : 'Loading demo…'}</div>
  }

  return (
    <DemoLocaleContext.Provider value={locale}>
      <ChakraProvider value={defaultSystem}>
        <FormI18nProvider locale={locale}>
          <div lang={locale} data-demo-ready="">{children}</div>
        </FormI18nProvider>
      </ChakraProvider>
    </DemoLocaleContext.Provider>
  )
}

export function DemoLocaleProvider({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div aria-hidden="true" style={{ minHeight: '6rem' }} />}>
      <DemoLocaleScope>{children}</DemoLocaleScope>
    </Suspense>
  )
}
