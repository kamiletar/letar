import { describe, expect, test } from 'bun:test'
import { ADAPTER_INSTALL, type AdapterKey } from '../src/lib/adapter-install'
import { adapterUrl, getUrlAdapter } from '../src/lib/adapter-selection'

describe('совместимость ссылок выбора адаптера', () => {
  test.each([
    ['fw=react&skin=shadcn', 'react-shadcn'],
    ['skin=shadcn', 'react-shadcn'],
    ['fw=vue', 'vue-headless'],
    ['fw=angular&variant=vue-shadcn&skin=shadcn', 'angular'],
    ['fw=react&variant=vue-shadcn&skin=shadcn', 'react-shadcn'],
    ['fw=invalid&variant=vue-shadcn', 'vue-shadcn'],
    ['fw=invalid&variant=constructor', null],
    ['', null],
  ])('%s выбирает %s', (query, expected) => {
    expect(getUrlAdapter(new URLSearchParams(query))).toBe(expected)
  })

  test.each(Object.keys(ADAPTER_INSTALL) as AdapterKey[])('%s переживает копирование URL', (adapter) => {
    const url = adapterUrl('https://example.test/ru/docs?other=1&skin=shadcn#example', adapter)
    expect(getUrlAdapter(url.searchParams)).toBe(adapter)
    expect(url.searchParams.get('other')).toBe('1')
    expect(url.hash).toBe('#example')
  })
})
