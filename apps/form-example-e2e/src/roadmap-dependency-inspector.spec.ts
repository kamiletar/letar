import { expect, type Locator, test } from '@playwright/test'

const route = '/examples/depends-on#roadmap-dependency-inspector'
const guide = '/en/docs/guides/depends-on#dependency-inspector'

async function expectEdges(
  section: Locator,
  expected: ReadonlyArray<readonly [source: string, target: string, kind: string]>,
) {
  const list = section.getByRole('list', { name: 'Dependency links' }).getByTestId('dependency-edge')
  const graph = section.getByRole('img', { name: 'Dependency graph' }).getByTestId('dependency-graph-edge')
  await expect(list).toHaveCount(expected.length)
  await expect(graph).toHaveCount(expected.length)
  for (const [index, [source, target, kind]] of expected.entries()) {
    for (const edge of [list.nth(index), graph.nth(index)]) {
      await expect(edge).toHaveAttribute('data-source', source)
      await expect(edge).toHaveAttribute('data-target', target)
      await expect(edge).toHaveAttribute('data-kind', kind)
    }
  }
}

for (const width of [320, 390, 1366]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`инспектор, ${width}px, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: scheme })
      const posts: string[] = []
      page.on('request', (request) => {
        if (request.method() === 'POST') {
          posts.push(request.url())
        }
      })

      await page.goto(route)
      const example = page.getByRole('region', { name: 'Dependency inspector scenarios' })
      const inspector = example.getByRole('region', { name: 'Dependency inspector', exact: true })
      const scenario = example.getByRole('combobox', { name: 'Scenario' })
      const sourceField = example.getByRole('textbox', { name: 'Field source' })
      const reset = example.getByRole('button', { name: 'Start over' })
      const cycles = inspector.getByRole('list', { name: 'Cycles' })
      const unknown = inspector.getByRole('list', { name: 'Unknown dependencies' })

      await expect(example).toBeVisible()
      await expect(example).not.toHaveAttribute('inert', /.*/)
      await expect(page.getByRole('combobox', { name: 'Способ оплаты' })).toBeVisible()
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
      await expect(example.getByRole('link', { name: 'Read the dependency inspector guide' })).toHaveAttribute(
        'href',
        new RegExp(`${guide}$`),
      )
      await expect(scenario).toHaveValue('Chain')
      await expectEdges(inspector, [['middle', 'result', 'calculated'], ['source', 'middle', 'when']])
      await expect(cycles).toHaveCount(0)
      await inspector.getByRole('button', { name: 'Focus source for middle' }).press('Enter')
      await expect(sourceField).toBeFocused()
      await expect(sourceField).toHaveCSS('outline-style', 'solid')
      await sourceField.fill('only-a-field-value')
      await expect(inspector).not.toContainText('only-a-field-value')

      const source = example.getByText('View scenario source', { exact: true })
      await source.press('Enter')
      await expect(example.locator('pre')).toContainText('DependencyInspector fields={fields}')
      await expect(example.locator('pre')).toContainText('middle')
      await expect(example.locator('pre')).not.toContainText('only-a-field-value')
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await source.press('Enter')

      await scenario.selectOption('Branching')
      await expectEdges(inspector, [['source', 'left', 'when'], ['source', 'right', 'dependsOn']])
      await expect(cycles).toHaveCount(0)
      await expect(unknown).toHaveCount(0)

      await scenario.selectOption('Cycle')
      await expectEdges(inspector, [['A', 'B', 'calculated'], ['B', 'A', 'calculated']])
      await expect(cycles).toContainText('A → B → A')
      await expect(unknown).toHaveCount(0)

      await scenario.selectOption('Unknown')
      await expectEdges(inspector, [['source', 'result', 'when']])
      await expect(unknown).toContainText('Dynamic source')
      await expect(unknown).toContainText('Source not described')
      await expect(unknown).toContainText('missingFlag')
      await expect(cycles).toHaveCount(0)
      await expect(inspector.getByRole('img', { name: 'Dependency graph' })).not.toContainText('missingFlag')
      await sourceField.fill('clear-at-restart')

      await reset.press('Enter')
      await expect(reset).toBeFocused()
      await expect(scenario).toHaveValue('Chain')
      await expect(sourceField).toHaveValue('')
      await expectEdges(inspector, [['middle', 'result', 'calculated'], ['source', 'middle', 'when']])
      await expect(cycles).toHaveCount(0)
      await expect(unknown).toHaveCount(0)
      await expect(page).toHaveURL(/roadmap-dependency-inspector$/)
      expect(posts).toEqual([])
    })
  }
}
