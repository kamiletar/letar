import type { KeymapConfig as Config } from '../../../src/types'
export type Field = 'layouts' | 'activeLayout'
export interface Draft {
  base: Config
  current: Config
  undo: Config[]
  redo: Config[]
  conflicts: Field[]
}
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
export function initial(base: Config): Draft {
  return { base, current: base, undo: [], redo: [], conflicts: [] }
}
export function edit(d: Draft, current: Config): Draft {
  if (same(current, d.current)) { return d }
  current = { ...d.base, layouts: current.layouts, activeLayout: current.activeLayout }
  return { ...d, current, undo: [...d.undo.slice(-49), d.current], redo: [] }
}
export function travel(d: Draft, from: 'undo' | 'redo'): Draft {
  const current = d[from].at(-1)
  if (!current || d.conflicts.length) { return d }
  const to = from === 'undo' ? 'redo' : 'undo'
  return { ...d, current, [from]: d[from].slice(0, -1), [to]: [...d[to], d.current] }
}
export function valid(c: Config) {
  return c.layouts.some((l) => l.name === c.activeLayout)
}
// Только эти два поля доступны для изменения в редакторе.
export function receive(d: Draft, base: Config, sent?: Config): Draft {
  if (sent && same(base, sent)) {
    if (same(d.current, sent)) { return initial(base) }
    const index = d.undo.map((snapshot) => JSON.stringify(snapshot)).lastIndexOf(JSON.stringify(sent))
    return { ...d, base, undo: index < 0 ? [base] : d.undo.slice(index), conflicts: [] }
  }
  const conflicts: Field[] = []
  function merge(c: Config, check = false) {
    const keep = (k: Field) => {
      if (same(d.base[k], base[k])) { return true }
      if (same(c[k], d.base[k])) { return false }
      if (check && !same(c[k], base[k])) { conflicts.push(k) }
      return true
    }
    return {
      ...base,
      layouts: keep('layouts') ? c.layouts : base.layouts,
      activeLayout: keep('activeLayout') ? c.activeLayout : base.activeLayout,
    }
  }
  const current = merge(d.current, true)
  for (const k of d.conflicts) { if (!same(current[k], base[k]) && !conflicts.includes(k)) { conflicts.push(k) } }
  if (!valid(current) && !conflicts.includes('activeLayout')) { conflicts.push('activeLayout') }
  const history = (stack: Config[]) => stack.map((c) => merge(c)).filter(valid)
  return { base, current, conflicts, undo: history(d.undo), redo: history(d.redo) }
}

export function resolveConflict(draft: Draft, choice: 'local' | 'external'): Draft {
  const field = draft.conflicts.includes('layouts') ? 'layouts' : draft.conflicts[0]
  if (!field) {
    return draft
  }

  const current = { ...draft.current }
  if (choice === 'external') {
    if (field === 'layouts') {
      current.layouts = draft.base.layouts
    } else {
      current.activeLayout = draft.base.activeLayout
    }
  }
  const conflicts = draft.conflicts.filter((conflict) => conflict !== field)
  if (!valid(current)) {
    // После выбора списка прежнее активное имя может отсутствовать в нём.
    current.activeLayout = current.layouts.find((layout) => layout.name === draft.base.activeLayout)?.name
      ?? current.layouts[0].name
  }
  return {
    ...draft,
    current,
    conflicts: conflicts.filter((conflict) => !same(current[conflict], draft.base[conflict])),
    undo: [],
    redo: [],
  }
}
