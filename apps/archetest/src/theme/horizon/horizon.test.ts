import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { horizonInk } from './graphics'

const css = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8')

function luminance(hex: string) {
  const channels = [1, 3, 5].map((offset) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrast(first: string, second: string) {
  const a = luminance(first)
  const b = luminance(second)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

describe('Горизонт', () => {
  it.each(['night', 'paper'])('сохраняет контраст на поверхности %s и вложенной панели', (theme) => {
    const block = css('tokens.css').split('[data-horizon="' + theme + '"]')[1]?.split('}')[0] ?? ''
    const tokens = Object.fromEntries(
      [...block.matchAll(/--hz-([\w-]+):\s*(#[\da-f]{6})\s*;/gi)].map(([, key, value]) => [key, value]),
    )
    if (theme === 'night') {
      expect(tokens).toMatchObject({ page: horizonInk.sky, action: horizonInk.star, self: horizonInk.nightSelf })
    } else {
      const { paper, panel, ink, muted, action, self } = horizonInk
      expect(tokens).toMatchObject({ page: paper, panel, ink, muted, action, self })
    }
    for (const bg of ['page', 'panel']) {
      for (const fg of ['ink', 'muted', 'action', 'self', 'peer', 'error', 'success']) {
        expect(contrast(tokens[fg], tokens[bg]), fg + ' / ' + bg).toBeGreaterThanOrEqual(4.5)
      }
      for (const fg of ['outline', 'focus']) {
        expect(contrast(tokens[fg], tokens[bg]), fg + ' / ' + bg).toBeGreaterThanOrEqual(3)
      }
    }
    expect(contrast(tokens['on-action'], tokens.action)).toBeGreaterThanOrEqual(4.5)
  })

  it('все ссылки компонентов указывают на существующие токены', () => {
    const source = css('tokens.css') + css('system.css')
    const declared = new Set([...source.matchAll(/(--hz-[\w-]+)\s*:/g)].map(([, name]) => name))
    const used = [...source.matchAll(/var\((--hz-[\w-]+)/g)].map(([, name]) => name)
    expect(used.length).toBeGreaterThan(0)
    expect(used.filter((name) => !declared.has(name))).toEqual([])
  })
})
