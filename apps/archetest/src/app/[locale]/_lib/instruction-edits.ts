import type { InstructionDraftRow, InstructionDraftRowId } from './instruction-draft'

export type Audience = 'close' | 'work'
export type Decision = { status: 'dismissed' } | { status: 'confirmed' | 'edited'; text: string; included?: boolean }
export type Decisions = Partial<Record<InstructionDraftRowId, Decision>>

export function suggestion(row: InstructionDraftRow, audience: Audience) {
  return audience === 'work' ? row.workPhrase ?? row.phrase : row.phrase
}

/** Берём только выбранные автором строки в порядке разделов. Ни одного поля основания. */
export function readerLines(draft: { rows: readonly Pick<InstructionDraftRow, 'id'>[] }, choices: Decisions): string[] {
  return draft.rows.flatMap(({ id }) => {
    const choice = choices[id]
    return choice && choice.status !== 'dismissed' && choice.included !== false ? [choice.text] : []
  })
}
