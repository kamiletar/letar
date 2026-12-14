import { expect, test } from '@playwright/test'

test('Язык страницы указан до запуска JavaScript', async ({ request }) => {
  for (const lang of ['ru', 'en']) {
    for (const suffix of ['', '/docs/installation']) {
      const response = await request.get('/' + lang + suffix)
      expect(response.ok()).toBe(true)
      const tags = (await response.text()).match(/<html\b[^>]*>/gi)
      expect(tags).toHaveLength(1)
      expect(tags?.[0]).toContain('lang="' + lang + '"')
    }
  }
  expect(new URL((await request.get('/')).url()).pathname).toBe('/en')
  for (const path of ['/demo/fields-all', '/sitemap.xml']) {
    expect((await request.get(path)).ok()).toBe(true)
  }
})
