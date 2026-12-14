import { ADAPTER_INSTALL, type AdapterKey, DEFAULT_ADAPTER } from './adapter-install'
import { DEFAULT_FRAMEWORK, type Framework, FRAMEWORK_QUERY_PARAM, isFramework, isSkin, SKIN_QUERY_PARAM } from './skin'

export const ADAPTER_QUERY_PARAM = 'variant'
export const ADAPTER_STORAGE_KEY = 'letar-forms-docs-adapter'

export function isAdapterKey(value: unknown): value is AdapterKey {
  return typeof value === 'string' && Object.hasOwn(ADAPTER_INSTALL, value)
}

export function adapterForFramework(framework: Framework, skin: unknown = undefined): AdapterKey {
  if (framework === 'react') { return skin === 'shadcn' ? 'react-shadcn' : DEFAULT_ADAPTER }
  return framework === 'vue' ? 'vue-headless' : 'angular'
}

export function getUrlAdapter(params: Pick<URLSearchParams, 'get'>): AdapterKey | null {
  const framework = params.get(FRAMEWORK_QUERY_PARAM)
  const adapter = params.get(ADAPTER_QUERY_PARAM)
  const skin = params.get(SKIN_QUERY_PARAM)
  if (isAdapterKey(adapter) && (!isFramework(framework) || ADAPTER_INSTALL[adapter].framework === framework)) {
    return adapter
  }
  if (isFramework(framework)) { return adapterForFramework(framework, skin) }
  return isSkin(skin) ? adapterForFramework(DEFAULT_FRAMEWORK, skin) : null
}

export function adapterUrl(href: string, adapter: AdapterKey): URL {
  const url = new URL(href)
  const { framework } = ADAPTER_INSTALL[adapter]
  url.searchParams.set(FRAMEWORK_QUERY_PARAM, framework)
  url.searchParams.set(ADAPTER_QUERY_PARAM, adapter)
  if (adapter === 'react-chakra' || adapter === 'react-shadcn') {
    url.searchParams.set(SKIN_QUERY_PARAM, adapter === 'react-shadcn' ? 'shadcn' : 'chakra')
  } else {
    url.searchParams.delete(SKIN_QUERY_PARAM)
  }
  return url
}
