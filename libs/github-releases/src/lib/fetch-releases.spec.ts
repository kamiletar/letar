import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchLatestRelease, fetchReleases } from './fetch-releases'

const mockRelease = (tag: string, draft = false, prerelease = false) => ({
  tag_name: tag,
  published_at: '2026-01-01T00:00:00Z',
  body: '',
  draft,
  prerelease,
  assets: [],
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchLatestRelease', () => {
  it('без tagPrefix бьёт в /releases/latest напрямую', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => mockRelease('v1.0.0') })
    vi.stubGlobal('fetch', fetchMock)

    const release = await fetchLatestRelease({ owner: 'kamiletar', repo: 'aira' })

    expect(release?.tag_name).toBe('v1.0.0')
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.github.com/repos/kamiletar/aira/releases/latest',
      expect.anything(),
    )
  })

  it('с tagPrefix берёт релиз с максимальной semver-версией среди совпадающих по префиксу', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        mockRelease('other-app-v2.0.0'),
        mockRelease('animatrona-v1.5.0'),
        mockRelease('animatrona-v1.4.0'),
      ],
    })
    vi.stubGlobal('fetch', fetchMock)

    const release = await fetchLatestRelease({ owner: 'kamiletar', repo: 'letar', tagPrefix: 'animatrona-v' })

    expect(release?.tag_name).toBe('animatrona-v1.5.0')
  })

  it('не полагается на порядок ответа API — GitHub может отдать релизы не по убыванию версии', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        // Именно этот порядок и был причиной бага: releases[0] возвращал устаревшую 1.4.0.
        mockRelease('animatrona-v1.4.0'),
        mockRelease('animatrona-v1.10.0'),
        mockRelease('animatrona-v1.5.0'),
      ],
    })
    vi.stubGlobal('fetch', fetchMock)

    const release = await fetchLatestRelease({ owner: 'kamiletar', repo: 'letar', tagPrefix: 'animatrona-v' })

    expect(release?.tag_name).toBe('animatrona-v1.10.0')
  })

  it('с tagPrefix возвращает null, если ни один релиз не совпал по префиксу', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [mockRelease('other-app-v2.0.0')],
    })
    vi.stubGlobal('fetch', fetchMock)

    const release = await fetchLatestRelease({ owner: 'kamiletar', repo: 'letar', tagPrefix: 'animatrona-v' })

    expect(release).toBeNull()
  })

  it('возвращает null на неуспешный ответ', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))

    const release = await fetchLatestRelease({ owner: 'kamiletar', repo: 'aira' })

    expect(release).toBeNull()
  })

  it('возвращает null при сетевой ошибке', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')))

    const release = await fetchLatestRelease({ owner: 'kamiletar', repo: 'aira' })

    expect(release).toBeNull()
  })
})

describe('fetchReleases', () => {
  it('отфильтровывает draft и prerelease', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [mockRelease('v3', true), mockRelease('v2', false, true), mockRelease('v1')],
      }),
    )

    const releases = await fetchReleases({ owner: 'kamiletar', repo: 'aira' })

    expect(releases.map((r) => r.tag_name)).toEqual(['v1'])
  })

  it('возвращает пустой массив на неуспешный ответ', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))

    const releases = await fetchReleases({ owner: 'kamiletar', repo: 'aira' })

    expect(releases).toEqual([])
  })
})

describe('поиск по страницам монорепозитория', () => {
  const options = { owner: 'org', repo: 'repo', tagPrefix: 'own-v' }
  const full = Array.from({ length: 100 }, (_, i) => mockRelease('other-v' + i))
  const page = (data: ReturnType<typeof mockRelease>[]) => ({ ok: true, json: async () => data })

  it('фильтрует до ограничения, а для последнего релиза сравнивает версии', async () => {
    const request = vi.fn(async (url: string) =>
      url.endsWith('&page=1') ? page(full) : page([
        mockRelease('own-v99', true),
        mockRelease('own-v88', false, true),
        mockRelease('own-v1.2.0'),
        mockRelease('own-v1.10.0'),
      ])
    )
    vi.stubGlobal('fetch', request)
    expect((await fetchReleases({ ...options, limit: 1 })).map((r) => r.tag_name)).toEqual(['own-v1.2.0'])
    expect((await fetchLatestRelease(options))?.tag_name).toBe('own-v1.10.0')
    expect(request).toHaveBeenCalledTimes(4)
  })

  it('не зацикливается при отсутствии подходящего тега', async () => {
    const request = vi.fn().mockResolvedValue(page(full))
    vi.stubGlobal('fetch', request)
    expect(await fetchLatestRelease(options)).toBeNull()
    expect(request).toHaveBeenCalledTimes(3)
  })

  it.each([403, 429, 500])('при HTTP %i не выдаёт неполную выборку за актуальную', async (status) => {
    const request = vi.fn().mockResolvedValueOnce(page([mockRelease('own-v1.0.0'), ...full.slice(1)]))
      .mockResolvedValue({ ok: false, status })
    vi.stubGlobal('fetch', request)
    expect(await fetchLatestRelease(options)).toBeNull()
    expect(request).toHaveBeenCalledTimes(2)
  })
})
