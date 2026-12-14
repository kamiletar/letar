'use client'

import { trackDocsAction } from '@/components/docs-analytics'

import { ADAPTER_INSTALL, type AdapterKey, DEFAULT_ADAPTER } from '@/lib/adapter-install'
import {
  ADAPTER_STORAGE_KEY,
  adapterForFramework,
  adapterUrl,
  getUrlAdapter,
  isAdapterKey,
} from '@/lib/adapter-selection'
import {
  DEFAULT_FRAMEWORK,
  type Framework,
  FRAMEWORK_STORAGE_KEY,
  isFramework,
  readStorage,
  type Skin,
  SKIN_STORAGE_KEY,
  writeStorage,
} from '@/lib/skin'
import { useSearchParams } from 'next/navigation'
import { createContext, type ReactNode, Suspense, useCallback, useContext, useEffect, useState } from 'react'

type SkinContextValue = {
  adapter: AdapterKey
  ready: boolean
  framework: Framework
  skin: Skin
  setAdapter: (adapter: AdapterKey) => void
}

const SkinContext = createContext<SkinContextValue | null>(null)

function UrlAdapterObserver({ onResolve }: { onResolve: (adapter: AdapterKey | null) => void }) {
  const params = useSearchParams()
  useEffect(() => onResolve(getUrlAdapter(params)), [onResolve, params])
  return null
}

function readStoredAdapter(): AdapterKey {
  const storedAdapter = readStorage(ADAPTER_STORAGE_KEY)
  if (isAdapterKey(storedAdapter)) { return storedAdapter }
  const framework = readStorage(FRAMEWORK_STORAGE_KEY)
  return adapterForFramework(isFramework(framework) ? framework : DEFAULT_FRAMEWORK, readStorage(SKIN_STORAGE_KEY))
}

export function SkinProvider({ children }: { children: ReactNode }) {
  // SSR и первый клиентский рендер показывают один и тот же вариант.
  const [adapter, setAdapterState] = useState<AdapterKey | null>(null)
  const resolved = adapter ?? DEFAULT_ADAPTER

  const resolveUrl = useCallback((fromUrl: AdapterKey | null) => {
    if (fromUrl) {
      writeStorage(ADAPTER_STORAGE_KEY, fromUrl)
      setAdapterState(fromUrl)
    } else {
      setAdapterState((previous) => previous ?? readStoredAdapter())
    }
  }, [])

  const setAdapter = useCallback((next: AdapterKey) => {
    trackDocsAction('docs-stack', next)
    setAdapterState(next)
    writeStorage(ADAPTER_STORAGE_KEY, next)
    window.history.replaceState(null, '', adapterUrl(window.location.href, next))
  }, [])

  return (
    <SkinContext
      value={{
        adapter: resolved,
        ready: adapter !== null,
        framework: ADAPTER_INSTALL[resolved].framework,
        skin: resolved === 'react-shadcn' ? 'shadcn' : 'chakra',
        setAdapter,
      }}
    >
      <Suspense fallback={null}>
        <UrlAdapterObserver onResolve={resolveUrl} />
      </Suspense>
      {children}
    </SkinContext>
  )
}

export function useSkin(): SkinContextValue {
  const ctx = useContext(SkinContext)
  if (!ctx) { throw new Error('useSkin() должен вызываться внутри <SkinProvider>') }
  return ctx
}
