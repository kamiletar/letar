'use client'

import { Box, Button, Code, Heading, HStack, Stack, Text } from '@chakra-ui/react'
import { useId, useMemo, useState } from 'react'
import {
  analyzeDependencyGraph,
  type DependencyEdge,
  type DependencyFieldDescription,
  type UnknownDependency,
} from '../src/lib/declarative/dependency-graph'

export interface DependencyInspectorProps {
  fields: readonly DependencyFieldDescription[]
  focusSource?: (path: string) => boolean
}

const reasonLabels: Record<UnknownDependency['reason'], string> = {
  dynamic: 'Dynamic source',
  'missing-field': 'Source not described',
  'invalid-path': 'Invalid dependency path',
}

function edgeKey({ source, target, kind }: DependencyEdge): string {
  return JSON.stringify([source, target, kind])
}

function edgeAttributes({ source, target, kind }: DependencyEdge) {
  return { 'data-source': source, 'data-target': target, 'data-kind': kind }
}

function DependencyDiagram({ edges }: { edges: readonly DependencyEdge[] }) {
  const markerId = useId()
  const sources = [...new Set(edges.map(({ source }) => source))]
  const targets = [...new Set(edges.map(({ target }) => target))].sort()
  const row = (index: number) => 40 + index * 28
  const sourceRows = new Map(sources.map((path, index) => [path, row(index)]))
  const targetRows = new Map(targets.map((path, index) => [path, row(index)]))
  const labelWidth = (paths: string[]) => Math.max(108, ...paths.map((path) => 24 + path.length * 8))
  const left = labelWidth(sources)
  const right = left + 160
  const middle = (left + right) / 2
  const width = right + labelWidth(targets)
  const height = row(Math.max(sources.length, targets.length) - 1) + 16

  return (
    <Box overflowX="auto" maxW="full" color="fg">
      <svg
        role="img"
        aria-label="Dependency graph"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        fontFamily="monospace"
        fontSize="12"
        fill="currentColor"
      >
        <defs>
          <marker id={markerId} markerWidth={8} markerHeight={8} refX={7} refY={4} orient="auto">
            <path d="M 0 1 L 7 4 L 0 7 Z" />
          </marker>
        </defs>
        <text x={8} y={14}>Source</text>
        <text x={right + 10} y={14}>Target</text>
        {edges.map((edge) => {
          const start = sourceRows.get(edge.source)
          const end = targetRows.get(edge.target)

          return (
            <path
              key={edgeKey(edge)}
              data-testid="dependency-graph-edge"
              {...edgeAttributes(edge)}
              d={`M ${left} ${start} C ${middle} ${start}, ${middle} ${end}, ${right} ${end}`}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.65}
              markerEnd={`url(#${markerId})`}
            />
          )
        })}
        {sources.map((path) => <text key={path} x={8} y={sourceRows.get(path)} dominantBaseline="middle">{path}</text>)}
        {targets.map((path) => (
          <text key={path} x={right + 10} y={targetRows.get(path)} dominantBaseline="middle">{path}</text>
        ))}
      </svg>
    </Box>
  )
}

/** Показывает только статический отчёт. Получатель сам определяет, куда можно перевести фокус. */
export function DependencyInspector({ fields, focusSource }: DependencyInspectorProps) {
  const headingId = useId()
  const [unavailable, setUnavailable] = useState('')
  const report = useMemo(() => analyzeDependencyGraph(fields), [fields])

  function navigate(path: string) {
    setUnavailable(focusSource?.(path) ? '' : `Source ${path} is unavailable in this view.`)
  }

  return (
    <Stack asChild gap={4} minW={0}>
      <section aria-labelledby={headingId}>
        <Heading id={headingId} size="sm">Dependency inspector</Heading>
        {report.edges.length > 0
          ? (
            <>
              <Stack as="ul" gap={2} aria-label="Dependency links">
                {report.edges.map((edge) => (
                  <Box as="li" key={edgeKey(edge)} data-testid="dependency-edge" {...edgeAttributes(edge)}>
                    <HStack gap={2} wrap="wrap">
                      <Code>{edge.source}</Code>
                      <Text aria-hidden="true">→</Text>
                      <Code>{edge.target}</Code>
                      <Text fontSize="sm" color="fg.muted">{edge.kind}</Text>
                      {focusSource && (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          aria-label={`Focus ${edge.source} for ${edge.target}`}
                          onClick={() => navigate(edge.source)}
                        >
                          Focus source
                        </Button>
                      )}
                    </HStack>
                  </Box>
                ))}
              </Stack>
              <DependencyDiagram edges={report.edges} />
            </>
          )
          : <Text>No explicit links.</Text>}
        {report.cycles.length > 0 && (
          <Stack gap={1}>
            <Heading size="xs">Cycles</Heading>
            <Stack as="ul" gap={1} aria-label="Cycles">
              {report.cycles.map((cycle) => <Box as="li" key={JSON.stringify(cycle)}>{cycle.join(' → ')}</Box>)}
            </Stack>
          </Stack>
        )}
        {report.unknownDependencies.length > 0 && (
          <Stack gap={1}>
            <Heading size="xs">Unknown dependencies</Heading>
            <Stack as="ul" gap={1} aria-label="Unknown dependencies">
              {report.unknownDependencies.map(({ target, source, kind, reason }) => (
                <Box as="li" key={JSON.stringify([target, source, kind, reason])}>
                  <Code>{target}</Code> <Text as="span">{reasonLabels[reason]}</Text> {source && <Code>{source}</Code>}
                </Box>
              ))}
            </Stack>
          </Stack>
        )}
        {focusSource && <Text role="status">{unavailable}</Text>}
      </section>
    </Stack>
  )
}
