import { confirmedExamples } from '@/lib/confirmed-examples'
import { readExampleFile } from './code-file/read-example-file'
import { ExampleTable } from './example-table'

const topics = [
  ['fields/string', 'Текст', 'Text'],
  ['fields/number', 'Числа', 'Number'],
  ['fields/select', 'Выбор', 'Select'],
  ['guides/multi-step', 'Шаги', 'Steps'],
  ['guides/table-editor', 'Таблица', 'Table'],
  ['guides/offline', 'Офлайн', 'Offline'],
] as const

export function ExampleMatrix({ lang }: { lang: 'ru' | 'en' }) {
  const ru = lang === 'ru'
  const rows = topics.map(([slug, ruTitle, enTitle]) => {
    const mdx = readExampleFile('apps/form-docs/content/docs/' + slug + (ru ? '.ru' : '') + '.mdx')
    const keys = confirmedExamples(mdx, (path) => {
      try {
        return Boolean(readExampleFile(path))
      } catch {
        return false
      }
    })
    return { slug, title: ru ? ruTitle : enTitle, keys }
  })
  return (
    <section id="examples" className="scroll-mt-24">
      <h2>{ru ? 'Примеры по стеку' : 'Examples by stack'}</h2>
      <p>
        {ru
          ? 'Ссылки ведут к коду в документации. «Не проверено» означает, что для этого стека нет подтверждённого примера в статье. API может быть доступен. Интерактивные демо ниже работают на React и Chakra UI.'
          : 'Links open source examples in the docs. “Unverified” means the article has no confirmed example for that stack. The API may still be available. Interactive demos below use React and Chakra UI.'}
      </p>
      <ExampleTable rows={rows} lang={lang} />
    </section>
  )
}
