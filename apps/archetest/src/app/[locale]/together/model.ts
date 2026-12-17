import { z } from 'zod/v4'
import { VIEW_CODES } from '../_lib/perspectives'

export const kind = z.enum(['couple', 'home', 'friends', 'family', 'work'])
export type Kind = z.infer<typeof kind>
export const COUNT = 11
const list = z.array(z.number().int().min(0).max(2).nullable()).length(COUNT)
const sheetSchema = z.strictObject({
  traits: z.array(z.enum(VIEW_CODES)).max(3).refine((v) => new Set(v).size === v.length),
  answers: list.refine((v) => v.some((entry) => entry !== null)),
  guesses: list.nullable(),
})
export type Sheet = z.infer<typeof sheetSchema>
export type Trait = Sheet['traits'][number]
export type Side = 'a' | 'b'
const feedback = z.enum(['helped', 'change', 'stop'])
export type Feedback = z.infer<typeof feedback>
export const command = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('share'), sheet: sheetSchema }),
  z.strictObject({ type: z.literal('withdraw') }),
  z.strictObject({
    type: z.literal('propose'),
    index: z.number().int().min(0).max(COUNT - 1),
    text: z.string().trim().max(400),
  }),
  z.strictObject({ type: z.literal('accept') }),
  z.strictObject({ type: z.literal('review'), value: feedback }),
  z.strictObject({ type: z.literal('stop') }),
])
export type Move = z.infer<typeof command>
interface Person {
  sheet: Sheet | null
  ready: boolean
  agreed: boolean
  review: Feedback | null
}
export interface Pair {
  // Отзыв начинает новый обмен, даже если пропущено несколько обновлений.
  generation?: number
  last?: { side: Side; action: Move['type'] }
  kind: Kind
  code: string
  a: Person
  b: Person
  plan: { index: number; text: string; until: number | null } | null
}
function empty(): Person {
  return { sheet: null, ready: false, agreed: false, review: null }
}
export function createState(context: Kind, code: string): Pair {
  return { kind: context, code, a: empty(), b: empty(), plan: null }
}
function opposite(side: Side) {
  return side === 'a' ? 'b' : 'a'
}
export function project(pair: Pair, side: Side) {
  const me = pair[side]
  const them = pair[opposite(side)]
  const shared = me.ready && them.ready
  const mine = me.sheet
  let other: Sheet | null = null
  if (shared && mine && them.sheet) {
    const guesses = them.sheet.guesses && mine.guesses
      ? them.sheet.guesses.map((guess, i) => mine.answers[i] === null || them.sheet?.answers[i] === null ? null : guess)
      : null
    other = {
      traits: them.sheet.traits,
      answers: them.sheet.answers.map((answer, i) => mine.answers[i] === null ? null : answer),
      guesses,
    }
  }
  return {
    generation: pair.generation ?? 0,
    kind: pair.kind,
    code: pair.code,
    mine,
    ready: me.ready,
    other,
    plan: shared ? pair.plan : null,
    agreed: me.agreed,
    partnerAgreed: them.agreed,
    review: me.review,
    partnerReview: me.review ? them.review : null,
  }
}
export type Report = ReturnType<typeof project>
export function change(state: Pair, side: Side, action: Move, now: number): Pair | null {
  const pair: Pair = { ...state, last: { side, action: action.type }, a: { ...state.a }, b: { ...state.b } }
  const me = pair[side]
  const them = pair[opposite(side)]
  if (action.type === 'share') {
    if (me.ready) { return null }
    // В рабочем режиме сравниваем только выбор в рабочих ситуациях.
    if (pair.kind === 'work' && (action.sheet.traits.length || action.sheet.guesses !== null)) { return null }
    me.sheet = action.sheet
    me.ready = true
    return pair
  }
  function reset() {
    pair.plan = null
    for (const p of [me, them]) {
      p.agreed = false
      p.review = null
    }
  }
  if (action.type === 'withdraw') {
    reset()
    pair.generation = (pair.generation ?? 0) + 1
    me.ready = false
    me.sheet = null
    them.ready = false
    return pair
  }
  if (!me.ready || !them.ready || !me.sheet || !them.sheet) { return null }
  switch (action.type) {
    case 'propose': {
      const { index, text } = action
      if (me.sheet.answers[index] === null || them.sheet.answers[index] === null) { return null }
      reset()
      pair.plan = { index, text, until: null }
      break
    }
    case 'accept':
      if (!pair.plan || me.agreed) { return null }
      me.agreed = true
      if (them.agreed) { pair.plan = { ...pair.plan, until: now + 7 * 86400000 } }
      break
    case 'review':
      if (!pair.plan?.until || now < pair.plan.until || me.review) { return null }
      me.review = action.value
      break
    case 'stop':
      reset()
  }
  return pair
}
