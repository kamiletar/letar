import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Синтетический выпуск в формате публичного зеркала. Не входит в контекст сборки.
export function createMirror(run) {
  const dir = join(run, 'blog-mirror')
  const slug = 'local-check'
  const post = {
    slug,
    entry: {
      category: 'article',
      title: 'Проверка локального зеркала',
      titleEn: 'Local mirror check',
      description: 'Тестовая публикация',
      descriptionEn: 'Test article',
      publishedAt: '2026-01-01T00:00:00.000Z',
      tags: [],
      featured: false,
    },
  }
  function article(lang, content) {
    const text = { type: 'text', attributes: { content }, children: [] }
    const paragraph = { type: 'paragraph', attributes: {}, children: [text] }
    return { ...post, lang, node: { type: 'document', attributes: {}, children: [paragraph] } }
  }
  const translations = {
    ru: article('ru', 'Локальный выпуск прочитан без сети.'),
    en: article('en', 'Offline mirror content loaded.'),
  }
  const bytes = JSON.stringify({
    schema: 1,
    commit: '0'.repeat(40),
    posts: [post],
    articles: { [slug]: translations },
    media: {},
  })
  const digest = createHash('sha256').update(bytes).digest('hex')
  const release = join(dir, 'releases', digest)
  mkdirSync(release, { recursive: true })
  writeFileSync(join(release, 'snapshot.json'), bytes)
  writeFileSync(
    join(dir, 'state.json'),
    JSON.stringify({ schema: 1, generation: 1, active: digest, history: [], hidden: [] }),
  )
  return {
    dir,
    digest,
    args: ['--mount', 'type=bind,source=' + dir + ',target=/mirror,readonly', '-e', 'BLOG_MIRROR_PUBLIC_DIR=/mirror'],
  }
}
