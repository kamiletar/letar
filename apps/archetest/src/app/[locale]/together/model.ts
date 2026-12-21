import { z } from 'zod/v4'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { VIEW_CODES } from '../_lib/perspectives'

export const kind = z.enum(['couple', 'home', 'friends', 'family', 'work'])
export type Kind = z.infer<typeof kind>
export const COUNT = 11
// Особая практика контакта вне банка из 11 вопросов.
export const CONTACT_PLAN = COUNT
const list = z.array(z.number().int().min(0).max(2).nullable()).length(COUNT)
const sheetSchema = z.strictObject({
  traits: z.array(z.enum(VIEW_CODES)).max(3).refine((v) => new Set(v).size === v.length),
  answers: list.refine((v) => v.some((entry) => entry !== null)),
  guesses: list.nullable(),
})
export type Point = { code: PersonalityTypeCode; score: number }
const contact = z.enum(['message', 'initiate', 'schedule', 'space'])
export type Contact = z.infer<typeof contact>
export type Sheet = z.infer<typeof sheetSchema> & { scores?: Point[]; contact?: Contact }
export type Trait = Sheet['traits'][number]
export type Side = 'a' | 'b'
const feedback = z.enum(['helped', 'change', 'stop', 'noOccasion', 'notTried'])
export type Feedback = z.infer<typeof feedback>
export const command = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('share'), sheet: sheetSchema }),
  z.strictObject({ type: z.literal('friend') }),
  z.strictObject({ type: z.literal('workProfiles'), enabled: z.boolean() }),
  z.strictObject({
    type: z.literal('answer'),
    index: z.number().int().min(0).max(COUNT - 1),
    value: z.number().int().min(0).max(2).nullable(),
  }),
  z.strictObject({ type: z.literal('contact'), value: contact.nullable() }),
  z.strictObject({ type: z.literal('withdraw') }),
  z.strictObject({
    type: z.literal('propose'),
    index: z.number().int().min(0).max(CONTACT_PLAN),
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
  // Срок нового приглашения задаётся отдельно от темы разбора.
  temporary?: true
  // Отзыв начинает новый обмен, даже если пропущено несколько обновлений.
  friend?: Side | 'live'
  workProfiles?: Side | 'live'
  generation?: number
  last?: { side: Side; action: Move['type'] }
  kind: Kind
  code: string
  a: Person
  b: Person
  plan: { version?: 2; index: number; text: string; until: number | null } | null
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
      ...(pair.friend === 'live'
        && { scores: them.sheet.scores, contact: mine.contact ? them.sheet.contact : undefined }),
      traits: them.sheet.traits,
      answers: them.sheet.answers.map((answer, i) => mine.answers[i] === null ? null : answer),
      guesses,
    }
  }
  return {
    pending: pair.friend === 'live' && them.sheet
      ? them.sheet.answers.flatMap((v, i) => v !== null && mine?.answers[i] === null ? [i] : [])
      : [],
    friend: pair.friend,
    ...(pair.temporary && { temporary: true as const }),
    workProfiles: pair.workProfiles,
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
    // Ответы о работе не содержат черт профиля или догадок.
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
  if (action.type === 'workProfiles') {
    if (pair.kind !== 'work') { return null }
    if (!action.enabled) {
      if (!pair.workProfiles) { return null }
      delete pair.workProfiles
      return pair
    }
    if (pair.workProfiles === side || pair.workProfiles === 'live') { return null }
    pair.workProfiles = pair.workProfiles ? 'live' : side
    return pair
  }
  if (action.type === 'friend') {
    if (pair.kind === 'work' || pair.friend === 'live' || pair.friend === side) { return null }
    if (!pair.friend) {
      pair.friend = side
      return pair
    }
    pair.friend = 'live'
    // Неподтверждённые черновики старой пары остаются закрытыми.
    for (const p of [me, them]) {
      if (!p.ready) { p.sheet = { traits: [], answers: Array(COUNT).fill(null), guesses: null } }
      p.ready = true
    }
    return pair
  }
  if (action.type === 'withdraw') {
    if (pair.friend === 'live') { return null }
    reset()
    pair.generation = (pair.generation ?? 0) + 1
    me.ready = false
    me.sheet = null
    them.ready = false
    return pair
  }
  if (!me.ready || !them.ready || !me.sheet || !them.sheet) { return null }
  switch (action.type) {
    case 'answer': {
      if (pair.friend !== 'live') { return null }
      if (pair.plan?.index === action.index) { reset() }
      me.sheet = {
        ...me.sheet,
        answers: me.sheet.answers.map((v, i) => i === action.index ? action.value : v),
        guesses: me.sheet.guesses?.map((v, i) => i === action.index ? null : v) ?? null,
      }
      break
    }
    case 'contact': {
      if (pair.friend !== 'live') { return null }
      if (pair.plan?.index === CONTACT_PLAN) { reset() }
      me.sheet = { ...me.sheet, contact: action.value ?? undefined }
      break
    }
    case 'propose': {
      const { index, text } = action
      if (index === CONTACT_PLAN) {
        if (pair.friend !== 'live' || !me.sheet.contact || !them.sheet.contact) { return null }
      } else if (me.sheet.answers[index] === null || them.sheet.answers[index] === null) { return null }
      reset()
      pair.plan = { ...(pair.friend === 'live' && { version: 2 as const }), index, text, until: null }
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
