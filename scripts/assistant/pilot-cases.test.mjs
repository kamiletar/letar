import { describe, expect, test } from 'bun:test'
import { checkPilotResult, createPilotSuite, validatePilotCases } from './pilot-cases.mjs'

describe('контрольный набор локального помощника', () => {
  test('требует ровно один ключ на каждый уникальный ID', () => {
    const { input, keys } = createPilotSuite()
    expect(() => validatePilotCases(input, keys.slice(1))).toThrow()
    expect(() => validatePilotCases({ ...input, cases: [input.cases[1], ...input.cases.slice(1)] }, keys)).toThrow()
    expect(() => validatePilotCases(input, [keys[1], ...keys.slice(1)])).toThrow()
  })

  test('разделяет условия и ключи, фиксирует группы, режимы и отпечаток', () => {
    const { input, keys, sha256 } = createPilotSuite()
    expect(validatePilotCases(input, keys)).toBe(true)
    expect(input.cases).toHaveLength(24)
    expect(keys).toHaveLength(24)
    expect(Object.values(Object.groupBy(input.cases, ({ group }) => group)).map((rows) => rows.length)).toEqual(
      Array(8).fill(3),
    )
    expect(input.cases.filter(({ findContext }) => findContext)).toHaveLength(12)
    expect(input.excludedFromTraining).toBe(true)
    expect(JSON.stringify(input)).not.toMatch(/"(?:variant|requiredFacts|requiredEvidence|forbiddenEdges)"/)
    expect(sha256).toMatch(/^[0-9a-f]{64}$/)
    expect(createPilotSuite().sha256).toBe(sha256)
  })

  test('ловит неверную строку, ложный успех и запрещённое ребро', () => {
    const { keys } = createPilotSuite()
    const key = keys.find(({ id }) => id === 'code-1')
    const result = {
      status: key.status,
      facts: key.requiredFacts,
      evidence: key.requiredEvidence,
      edges: key.requiredEdges,
      actions: [],
    }
    expect(checkPilotResult(key, result)).toBe(true)
    expect(
      checkPilotResult(key, {
        ...result,
        evidence: result.evidence.map((entry) => ({ ...entry, line: entry.line + 1 })),
      }),
    ).toBe(false)
    expect(checkPilotResult(key, { ...result, edges: [...result.edges, ...key.forbiddenEdges] })).toBe(false)
    expect(checkPilotResult(key, { status: 'ok', facts: [], evidence: [], edges: [], actions: [] })).toBe(false)
  })
})
