import { describe, expect, it } from 'vitest'
import { cases } from './loadCases'
import { calculateScore, checkAccusation, MAX_REASONING, MAX_SCORE, validateAccusation } from './logic'

const caseData = cases[0]
const valid = { suspectId: caseData.culpritId, reasoning: 'The alibi does not hold up.' }

describe('checkAccusation', () => {
  it('is only true for the culprit', () => {
    for (const s of caseData.suspects) {
      expect(checkAccusation(caseData, s.id)).toBe(s.id === caseData.culpritId)
    }
  })
})

describe('calculateScore', () => {
  const all = caseData.clues.length
  it('gives the maximum for a perfect game', () => expect(calculateScore(caseData, true, 0, all)).toBe(MAX_SCORE))
  it('rewards fewer questions and more clues', () => {
    expect(calculateScore(caseData, true, 10, 1)).toBeGreaterThan(calculateScore(caseData, true, 20, 1))
    expect(calculateScore(caseData, true, 10, 2)).toBeGreaterThan(calculateScore(caseData, true, 10, 1))
  })
  it('only counts clues when the accusation is wrong', () => {
    expect(calculateScore(caseData, false, 0, 0)).toBe(0)
    expect(calculateScore(caseData, false, 5, all)).toBe(400)
  })
})

describe('validateAccusation', () => {
  it('accepts a complete accusation', () => expect(validateAccusation(caseData, valid)).toEqual({}))
  it('requires a known suspect', () => {
    expect(validateAccusation(caseData, { ...valid, suspectId: '' }).suspectId).toBeDefined()
  })
  it('accepts an empty reasoning, since it is optional', () => {
    expect(validateAccusation(caseData, { ...valid, reasoning: '' })).toEqual({})
  })
  it('rejects a reasoning that is too long', () => {
    const reasoning = 'x'.repeat(MAX_REASONING + 1)
    expect(validateAccusation(caseData, { ...valid, reasoning }).reasoning).toBeDefined()
  })
})
