import { highlight } from 'fumadocs-core/highlight'
import { CodeBlock, Pre } from 'fumadocs-ui/components/codeblock'

export interface HighlightedCodeProps {
  code: string
  lang?: string
  title?: string
}

/**
 * Подсвечивает код на сервере (Fumadocs Highlights) и рендерит в стандартном
 * `CodeBlock` fumadocs-ui — тот же визуальный компонент, что и у ручных ```tsx-блоков в MDX.
 *
 * Асинхронный серверный компонент — highlight-разметка попадает в HTML на этапе сборки
 * (решение 2, P7 PLAN.md), без клиентского JS для подсветки.
 */
export async function HighlightedCode({ code, lang = 'tsx', title }: HighlightedCodeProps) {
  const rendered = await highlight(code, {
    lang,
    components: { pre: Pre },
  })

  return <CodeBlock title={title}>{rendered}</CodeBlock>
}
