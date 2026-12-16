import { getBankSlot } from '../_data/bank-v4/registry'
import type { AnsweredQuestionInput } from './scoring-core'

export type CumulativeAnswer = AnsweredQuestionInput & { id: string }

/** Принимает ответы по порядку времени. Новая редакция занимает место оригинала. */
export function appendCumulativeAnswer(
  slots: Map<string, CumulativeAnswer>,
  question: Omit<CumulativeAnswer, 'selectedOption'>,
  selectedOption: number,
): boolean {
  if (!question.options[selectedOption]) { return false }
  const slot = getBankSlot(question.id)
  const previous = slots.get(slot)
  if (previous?.id === question.id && previous.selectedOption === selectedOption) { return false }
  if (previous && previous.id !== slot && question.id === slot) { return false }
  slots.set(slot, { ...question, selectedOption })
  return true
}
