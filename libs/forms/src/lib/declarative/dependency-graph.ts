export type DependencyKind = 'when' | 'calculated' | 'dependsOn'

export interface FieldDependencyDescription {
  readonly kind: DependencyKind
  /** Отсутствует, если у динамической зависимости нет явного источника. */
  readonly path?: string
  /** Полный путь группы, в которой объявлена относительная зависимость. */
  readonly relativeTo?: string
}

export interface DependencyFieldDescription {
  readonly path: string
  readonly dependencies?: readonly FieldDependencyDescription[]
}

export interface DependencyEdge {
  readonly source: string
  readonly target: string
  readonly kind: DependencyKind
}

export type UnknownDependency =
  | (DependencyEdge & { readonly reason: 'missing-field' })
  | {
    readonly target: string
    readonly kind: DependencyKind
    readonly reason: 'dynamic' | 'invalid-path'
    readonly source?: never
  }

export interface DependencyGraph {
  readonly fields: readonly string[]
  readonly edges: readonly DependencyEdge[]
  readonly cycles: readonly (readonly string[])[]
  readonly unknownDependencies: readonly UnknownDependency[]
}

const fieldPathPattern = /^(?:[^.[\]/\s]+|\[(?:0|[1-9]\d*)\])(?:\[(?:0|[1-9]\d*)\]|\.[^.[\]/\s]+)*$/

function normalizeFieldPath(path: string): string | undefined {
  if (path.trim() !== path || !fieldPathPattern.test(path)) { return undefined }
  return path.replace(/\[(\d+)\]/g, '.$1').replace(/^\./, '')
}

function comparePaths(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0
}

function findCycles(fields: readonly string[], edges: readonly DependencyEdge[]): string[][] {
  const adjacent = new Map<string, Set<string>>()
  for (const { source, target } of edges) {
    const targets = adjacent.get(source) ?? new Set<string>()
    targets.add(target)
    adjacent.set(source, targets)
  }

  const cycles: string[][] = []
  const completed = new Set<string>()
  const active = new Map<string, number>()
  const stack: Array<{ path: string; neighbors: Iterator<string> }> = []

  function visit(path: string) {
    active.set(path, stack.length)
    stack.push({ path, neighbors: (adjacent.get(path) ?? []).values() })
  }

  for (const path of fields) {
    if (completed.has(path)) { continue }
    visit(path)

    for (let frame = stack.at(-1); frame; frame = stack.at(-1)) {
      const next = frame.neighbors.next()
      if (next.done) {
        active.delete(frame.path)
        completed.add(frame.path)
        stack.pop()
        continue
      }

      const target = next.value
      const activeIndex = active.get(target)
      if (activeIndex !== undefined) {
        const cycle = stack.slice(activeIndex).map(({ path }) => path)
        cycle.push(target)
        cycles.push(cycle)
      } else if (!completed.has(target)) {
        visit(target)
      }
    }
  }

  return cycles
}

/** Строит отчёт по декларациям без чтения состояния формы и без выполнения функций. */
export function analyzeDependencyGraph(descriptions: readonly DependencyFieldDescription[]): DependencyGraph {
  const knownFields = new Set<string>()
  const targets: Array<{ target: string; dependencies: readonly FieldDependencyDescription[] }> = []
  for (const { path, dependencies } of descriptions) {
    const target = normalizeFieldPath(path)
    if (target === undefined) { continue }
    knownFields.add(target)
    if (dependencies) { targets.push({ target, dependencies }) }
  }

  const edgesByKey = new Map<string, DependencyEdge>()
  const unknownByKey = new Map<string, UnknownDependency>()
  for (const { target, dependencies } of targets) {
    for (const { kind, path, relativeTo } of dependencies) {
      const sourcePath = path === undefined ? undefined : normalizeFieldPath(path)
      const scope = relativeTo === undefined ? undefined : normalizeFieldPath(relativeTo)
      if (sourcePath === undefined || (relativeTo !== undefined && scope === undefined)) {
        const reason = path === undefined ? 'dynamic' : 'invalid-path'
        unknownByKey.set(JSON.stringify([target, kind, reason]), { target, kind, reason })
        continue
      }

      const source = scope === undefined ? sourcePath : scope + '.' + sourcePath
      const edge = { source, target, kind }
      const key = JSON.stringify([source, target, kind])
      if (knownFields.has(source)) {
        edgesByKey.set(key, edge)
      } else {
        unknownByKey.set(key, { ...edge, reason: 'missing-field' })
      }
    }
  }

  const fields = [...knownFields].sort(comparePaths)
  const edges = [...edgesByKey.values()].sort((left, right) =>
    comparePaths(left.source, right.source) || comparePaths(left.target, right.target)
    || comparePaths(left.kind, right.kind)
  )
  const unknownDependencies = [...unknownByKey.values()].sort((left, right) =>
    comparePaths(left.target, right.target)
    || comparePaths(left.kind, right.kind)
    || comparePaths(left.reason, right.reason)
    || comparePaths(left.source ?? '', right.source ?? '')
  )

  return { fields, edges, cycles: findCycles(fields, edges), unknownDependencies }
}
