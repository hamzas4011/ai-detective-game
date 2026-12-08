import { describe, expect, it } from 'vitest'
import { cases } from './loadCases'
import { checkAccusation, MAX_REASONING, validateAccusation } from './logic'

const caseData = cases[0]
const valid = { suspectId: caseData.culpritId, reasoning: 'The alibi does not hold up.' }

describe('checkAccusation', () => {
  it('is only true for the culprit', () => {
    for (const s of caseData.suspects) {
      expect(checkAccusation(caseData, s.id)).toBe(s.id === caseData.culpritId)
    }
  })
})

describe('validateAccusation', () => {
  it('accepts a complete accusation', () => expect(validateAccusation(caseData, valid)).toEqual({}))
  it('requires a known suspect', () => {
    expect(validateAccusation(caseData, { ...valid, suspectId: '' }).suspectId).toBeDefined()
  })
  it.each(['', '            ', 'x'.repeat(MAX_REASONING + 1)])('rejects bad reasoning', (reasoning) => {
    expect(validateAccusation(caseData, { ...valid, reasoning }).reasoning).toBeDefined()
  })
})
