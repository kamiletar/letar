const main = 'apps/panel/src/view.tsx'
const demo = 'libs/demo/src/widget.ts'
const barrel = 'libs/demo/src/index.ts'
const cycle = 'libs/demo/src/cycle.ts'
const other = 'libs/other/src/widget.ts'
const directTest = 'libs/demo/src/widget.spec.ts'
const indirectTest = 'apps/panel/src/view.test.tsx'
const privateImport = 'apps/panel/src/private.ts'

export interface GraphFixturePoint {
  path: string
  name: string
  line: number
}

export interface GraphFixtureEdge {
  from: GraphFixturePoint
  to: GraphFixturePoint
  kind: 'import' | 'reexport' | 'type' | 'call' | 'jsx'
}

const point = (path: string, name: string, line: number) => ({ path, name, line })
const connect = (kind: GraphFixtureEdge['kind'], from: GraphFixturePoint, to: GraphFixturePoint) => ({ kind, from, to })
const widget = point(demo, 'Widget', 2)
const shadow = point(other, 'Widget', 1)
const view = point(main, 'Panel', 3)

/** Автономный эталон разработки. Рёбра размечены вручную, отдельно от парсера и пилота. */
export function graphFixture() {
  return {
    files: {
      [demo]:
        'export type WidgetProps = { text: string }\nexport function Widget({ text }: WidgetProps) { return text }\n',
      [barrel]: "export { Widget as DemoWidget, type WidgetProps } from './widget'\nexport * from './cycle'\n",
      [cycle]: "export * from './index'\nexport const hint = () => 'публичная подсказка'\n",
      [other]: 'export function Widget() { return "другой пакет" }\n',
      [main]: "import { DemoWidget as LocalWidget } from '@letar/demo'\n"
        + "import type { WidgetProps } from '@letar/demo'\n"
        + 'export function Panel(props: WidgetProps) {\n'
        + '  return <LocalWidget {...props} />\n}\n'
        + 'export function shadowed(LocalWidget: () => string) {\n'
        + '  return LocalWidget()\n}\n'
        + 'export const sample = "LocalWidget()"\n'
        + '// LocalWidget()\n'
        + 'export const load = (name: string) => import(name)\n',
      [directTest]: "import { Widget } from './widget'\nexport const checkWidget = () => Widget({ text: 'тест' })\n",
      [indirectTest]: "import { Panel } from './view'\nexport const checkPanel = () => Panel({ text: 'тест' })\n",
      [privateImport]: "export { internal } from '../../private-module/src/index'\n",
      'libs/demo/package.json': '{"name":"@letar/demo","exports":{".":"./src/index.ts"}}\n',
      'libs/other/package.json': '{"name":"@letar/other","exports":"./src/widget.ts"}\n',
    },
    required: [
      connect('jsx', point(main, 'Panel', 4), widget),
      connect('call', point(directTest, 'checkWidget', 2), widget),
      connect('call', point(indirectTest, 'checkPanel', 2), view),
      connect('import', point(main, 'LocalWidget', 1), widget),
      connect('type', point(main, 'WidgetProps', 2), point(demo, 'WidgetProps', 1)),
      connect('reexport', point(barrel, 'DemoWidget', 1), widget),
    ],
    forbidden: [
      connect('jsx', point(main, 'Panel', 4), shadow),
      connect('call', point(main, 'shadowed', 7), widget),
      connect('call', point(main, 'sample', 9), widget),
      connect('call', point(main, 'sample', 10), widget),
      connect('call', point(main, 'WidgetProps', 2), point(demo, 'WidgetProps', 1)),
      connect(
        'reexport',
        point(privateImport, 'internal', 1),
        point('apps/private-module/src/index.ts', 'internal', 1),
      ),
    ],
    unresolved: [
      { at: point(main, 'load', 11), reason: 'dynamic' },
      { at: point(privateImport, 'internal', 1), reason: 'outside-manifest' },
    ],
  }
}

function edgeKey({ kind, from, to }: GraphFixtureEdge) {
  return JSON.stringify([
    kind,
    from.path.replaceAll('\\', '/'),
    from.line,
    from.name,
    to.path.replaceAll('\\', '/'),
    to.line,
    to.name,
  ])
}

export function checkGraphFixture(edges: readonly GraphFixtureEdge[]) {
  const { required, forbidden } = graphFixture()
  const keys = new Set(edges.map(edgeKey))
  const issues: string[] = []
  if (required.some((edge) => !keys.has(edgeKey(edge)))) { issues.push('missing') }
  if (forbidden.some((edge) => keys.has(edgeKey(edge)))) { issues.push('forbidden') }
  return issues
}
