import { describe, expect, it } from 'vitest'
import { buildInstructionDraft, type InstructionDraftInput, type InstructionDraftRowId } from './instruction-draft'

// Накопленный снимок Ильи из AT-181. В AVD и SZD пересекаются 16 ответов.
const profile: InstructionDraftInput = {
  scores: { AVD: 76, SZD: 55, ALX: 33.3, FAI: 42.9 },
  relevantCounts: { AVD: 25, SZD: 26, ALX: 5, FAI: 6 },
  confidence: { AVD: 'moderate', SZD: 'moderate', ALX: 'low', FAI: 'low' },
  bankVersion: 4,
  scoringVersion: 2,
}

const rowIds: InstructionDraftRowId[] = ['observation', 'meaning', 'help', 'avoid', 'reply', 'own-step']

describe.each(['ru', 'en'] as const)('Если я замолчал (%s)', (locale) => {
  const isRu = locale === 'ru'
  const draft = (input = profile) => buildInstructionDraft(input, locale)
  const row = (id: InstructionDraftRowId, input = profile) => draft(input).rows.find((item) => item.id === id)!

  it('даёт шесть редактируемых строк и оставляет четыре возможных смысла одной и той же паузы', () => {
    const { rows } = draft()
    expect(rows.map(({ id }) => id)).toEqual(rowIds)
    for (const { title, phrase, alternative, basis } of rows) {
      expect(title).toBeTruthy()
      expect(phrase).toBeTruthy()
      expect(alternative).not.toBe(phrase)
      expect(basis).toContain(isRu ? 'Банк v4, расчёт v2' : 'Bank v4, scoring v2')
      expect(`${phrase} ${alternative}`).not.toMatch(/AVD|SZD|ALX|%|v4/)
    }
    expect(row('meaning').phrase).toMatch(
      isRu
        ? /хорошо в тишине.*слишком много.*трудно начать снова.*жду перемен/
        : /enjoy the quiet.*overwhelmed.*struggle to restart.*waiting for something to change/,
    )
    expect(row('avoid').phrase).toMatch(isRu ? /если я прошу тишины.*остановись/i : /if I ask for quiet.*stop/i)
    expect(row('reply').workPhrase).toMatch(isRu ? /комментарий/ : /comment/)
  })

  it('при той же AVD даёт запасную реплику для высокого ALX, отмечая низкую уверенность', () => {
    const higher = { ...profile, scores: { ...profile.scores, ALX: 66.7 } }
    expect(row('meaning', higher)).toEqual(row('meaning'))
    expect(row('reply', higher).phrase).toBe(row('reply').phrase)
    expect(row('reply', higher).alternative).not.toBe(row('reply').alternative)
    expect(row('reply', higher).alternative).toMatch(
      isRu ? /если я ещё подбираю слова/i : /if I’m still finding the words/i,
    )
    expect(row('reply', higher).basis).toMatch(
      isRu ? /66,7%.*5 ответов.*низкая уверенность/ : /66\.7%.*5 answers.*low confidence/,
    )
  })

  it('сохраняет нейтральную реплику при пропуске, измеренном нуле и слабом покрытии', () => {
    const absent = { ...profile, relevantCounts: { ...profile.relevantCounts, ALX: 0 } }
    const zero = { ...profile, scores: { ...profile.scores, ALX: 0 } }
    const few = {
      ...profile,
      scores: { ...profile.scores, ALX: 66.7 },
      relevantCounts: { ...profile.relevantCounts, ALX: 4 },
    }
    const invalid = { ...profile, scores: { ...profile.scores, ALX: Infinity } }
    for (const input of [absent, zero, few, invalid]) {
      expect(row('reply', input).phrase).toBe(row('reply').phrase)
      expect(row('reply', input).alternative).toBe(row('reply').alternative)
    }
    expect(row('reply', absent).basis).toMatch(isRu ? /балл отсутствует.*0 ответов/ : /score unavailable.*0 answers/)
    expect(row('reply', zero).basis).toMatch(/\b0%/)
    expect(row('reply', few).basis).toMatch(
      isRu ? /66,7%.*4 ответа.*мало ответов/ : /66\.7%.*4 answers.*too few answers/,
    )
  })

  it('не складывает перекрывающиеся ответы при объяснении основания', () => {
    const { basis } = row('meaning')
    expect(basis).toMatch(/AVD.*76%.*25/)
    expect(basis).toMatch(/SZD.*55%.*26/)
    expect(basis).toMatch(isRu ? /ответы.*могут пересекаться/i : /answers can overlap/i)
    expect(basis).not.toContain('51')
  })

  it('предлагает конкретный вопрос по AVD только при достаточном покрытии и уверенности', () => {
    const fewerAnswers = { ...profile, relevantCounts: { ...profile.relevantCounts, AVD: 14 } }
    const lowConfidence = { ...profile, confidence: { ...profile.confidence, AVD: 'low' as const } }
    const neutral = row('help', fewerAnswers)
    expect(row('help').phrase).toBe(neutral.phrase)
    expect(row('help').alternative).toMatch(isRu ? /вопрос без оценки/ : /specific, neutral question/)
    expect(row('help').alternative).not.toBe(neutral.alternative)
    expect(row('help', lowConfidence).alternative).toBe(neutral.alternative)
  })

  it('при уверенных AVD и SZD меняет основную подсказку о помощи и объясняет её по обеим шкалам', () => {
    const solitude = { ...profile, scores: { ...profile.scores, SZD: 72 } }
    const { phrase, basis } = row('help', solitude)
    expect(phrase).not.toBe(row('help').phrase)
    expect(phrase).toMatch(isRu ? /если мне хорошо в тишине/i : /if I’m enjoying the quiet/i)
    expect(basis).toMatch(/AVD.*76%.*25.*SZD.*72%.*26/)
    expect(basis).toMatch(isRu ? /ответы.*могут пересекаться/i : /answers can overlap/i)
  })

  it('при уверенных AVD и ALX меняет основную реплику, не приписывая причину паузы', () => {
    const feelings: InstructionDraftInput = {
      ...profile,
      scores: { ...profile.scores, ALX: 66.7 },
      relevantCounts: { ...profile.relevantCounts, ALX: 20 },
      confidence: { ...profile.confidence, ALX: 'moderate' },
    }
    const { phrase, basis } = row('reply', feelings)
    expect(phrase).not.toBe(row('reply').phrase)
    expect(phrase).toMatch(isRu ? /если я.*подбираю слова/i : /if I’m still finding the words/i)
    expect(basis).toMatch(isRu ? /AVD.*76%.*ALX.*66,7%.*20 ответов/ : /AVD.*76%.*ALX.*66\.7%.*20 answers/)
    expect(row('meaning', feelings)).toEqual(row('meaning'))
  })

  it('держит черновик пригодным без измерений и не подменяет отсутствующую уверенность', () => {
    const empty = { ...profile, scores: {}, relevantCounts: {}, confidence: {} }
    const noConfidence = { ...profile, scores: { ...profile.scores, ALX: 66.7 }, confidence: {} }
    expect(draft(empty).rows.map(({ id }) => id)).toEqual(rowIds)
    expect(row('reply', empty).basis).toMatch(isRu ? /число ответов неизвестно/ : /answer count unavailable/)
    expect(row('reply', noConfidence).basis).toMatch(isRu ? /уверенность неизвестна/ : /confidence unavailable/)
    expect(row('reply', noConfidence).alternative).toBe(row('reply', empty).alternative)
  })

  it('игнорирует состояния, данные выбранной связи, доверие и закрытые шкалы', () => {
    const excluded = { BAR: 100, DPR: 100, AAX: 100, AAV: 100, FAI: 99, RES_AFF: 100, RES_PHYS: 100, SPEC_INT: 100 }
    const relevantCounts = Object.fromEntries(Object.keys(excluded).map((key) => [key, 40]))
    const confidence = Object.fromEntries(Object.keys(excluded).map((key) => [key, 'high' as const]))
    expect(draft({
      ...profile,
      scores: { ...profile.scores, ...excluded },
      relevantCounts: { ...profile.relevantCounts, ...relevantCounts },
      confidence: { ...profile.confidence, ...confidence },
    })).toEqual(draft())
  })

  it('повторяется с тем же снимком и учитывает новую порцию, не меняя входные карты', () => {
    const input = Object.freeze({
      ...profile,
      scores: Object.freeze({ ...profile.scores }),
      relevantCounts: Object.freeze({ ...profile.relevantCounts }),
      confidence: Object.freeze({ ...profile.confidence }),
    })
    const first = draft(input)
    expect(draft(input)).toEqual(first)
    const next = draft({
      ...input,
      relevantCounts: { ...input.relevantCounts, AVD: 27 },
      bankVersion: 5,
      scoringVersion: 3,
    })
    expect(next.rows.map(({ id }) => id)).toEqual(rowIds)
    expect(next.rows[2].basis).toMatch(isRu ? /27 ответов.*Банк v5, расчёт v3/ : /27 answers.*Bank v5, scoring v3/)
    expect(input).toEqual(profile)
  })
})
