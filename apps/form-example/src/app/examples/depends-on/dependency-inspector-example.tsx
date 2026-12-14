'use client'

import { ArticleLink } from '@/components/article-link'
import { Button, Code, Field, Heading, Input, NativeSelect, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { DependencyInspector, type DependencyInspectorProps } from '@forms-demo/dependency-inspector'
import { useRef, useState } from 'react'

const scenarios = {
  Chain: [
    { path: 'source' },
    { path: 'middle', dependencies: [{ kind: 'when', path: 'source' }] },
    { path: 'result', dependencies: [{ kind: 'calculated', path: 'middle' }] },
  ],
  Branching: [
    { path: 'source' },
    { path: 'left', dependencies: [{ kind: 'when', path: 'source' }] },
    { path: 'right', dependencies: [{ kind: 'dependsOn', path: 'source' }] },
  ],
  Cycle: [
    { path: 'A', dependencies: [{ kind: 'calculated', path: 'B' }] },
    { path: 'B', dependencies: [{ kind: 'calculated', path: 'A' }] },
  ],
  Unknown: [
    { path: 'source' },
    {
      path: 'result',
      dependencies: [
        { kind: 'when', path: 'source' },
        { kind: 'calculated' },
        { kind: 'when', path: 'missingFlag' },
      ],
    },
  ],
} satisfies Record<string, DependencyInspectorProps['fields']>

type Scenario = keyof typeof scenarios

const focus = { outline: '2px solid', outlineColor: 'fg', outlineOffset: '2px' }

export function DependencyInspectorExample({ ready }: { ready: boolean }) {
  const [scenario, setScenario] = useState<Scenario>('Chain')
  const [round, setRound] = useState(0)
  const inputs = useRef(new Map<string, HTMLInputElement>())

  const fields = scenarios[scenario]
  const exampleKey = scenario + '-' + round
  const source = `import { DependencyInspector, type DependencyInspectorProps } from '@forms-demo/dependency-inspector'

const fields: DependencyInspectorProps['fields'] = ${JSON.stringify(fields, null, 2)}

export function Example() {
  return <DependencyInspector fields={fields} />
}`

  function focusSource(path: string) {
    const input = inputs.current.get(path)
    input?.focus()
    return input !== undefined && input.ownerDocument.activeElement === input
  }

  function startOver() {
    setScenario('Chain')
    setRound((previous) => previous + 1)
  }

  return (
    <Stack asChild gap={4} minW={0} borderTopWidth="1px" pt={6} scrollMarginTop={20}>
      <section id="roadmap-dependency-inspector" aria-labelledby="roadmap-dependency-inspector-title" inert={!ready}>
        <Heading id="roadmap-dependency-inspector-title" size="md">Dependency inspector scenarios</Heading>
        <Text color="fg.muted">
          Switch scenarios to compare explicit paths, cycles and unknown dependencies. Focus source moves to an example
          field so you can check the keyboard interaction. The inspector uses only the declarations.
        </Text>

        <Field.Root maxW="xs">
          <Field.Label>Scenario</Field.Label>
          <NativeSelect.Root>
            <NativeSelect.Field
              aria-label="Scenario"
              value={scenario}
              onChange={(event) => setScenario(event.currentTarget.value as Scenario)}
            >
              {Object.keys(scenarios).map((name) => <option key={name} value={name}>{name}</option>)}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Field.Root>

        <SimpleGrid key={'fields-' + exampleKey} columns={{ base: 1, sm: 3 }} gap={3}>
          {fields.map(({ path }) => (
            <Field.Root key={path}>
              <Field.Label>Field {path}</Field.Label>
              <Input
                size="sm"
                _focus={focus}
                ref={(node) => {
                  if (node) {
                    inputs.current.set(path, node)
                  } else {
                    inputs.current.delete(path)
                  }
                }}
              />
            </Field.Root>
          ))}
        </SimpleGrid>
        <DependencyInspector key={'report-' + exampleKey} fields={fields} focusSource={focusSource} />

        <Button type="button" variant="outline" alignSelf="start" _focus={focus} onClick={startOver}>Start over</Button>
        <ArticleLink guidePath="guides/depends-on#dependency-inspector" label="Read the dependency inspector guide" />
        <details>
          <summary>View scenario source</summary>
          <Code asChild display="block" whiteSpace="pre-wrap" overflowWrap="anywhere" p={3}>
            <pre>{source}</pre>
          </Code>
        </details>
      </section>
    </Stack>
  )
}
