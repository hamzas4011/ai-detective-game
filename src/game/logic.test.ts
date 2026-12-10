import { describe, expect, it } from 'vitest'
import { cases } from './loadCases'
import { checkAccusation, MAX_REASONING, rankGame, validateAccusation } from './logic'

const caseData = cases[0]
const valid = { suspectId: caseData.culpritId, reasoning: 'The alibi does not hold up.' }

describe('checkAccusation', () => {
  it('is only true for the culprit', () => {
    for (const s of caseData.suspects) {
      expect(checkAccusation(caseData, s.id)).toBe(s.id === caseData.culpritId)
    }
  })
})

describe('rankGame', () => {
  const evidence = caseData.clues.filter((c) => c.suspectId === caseData.culpritId).map((c) => c.id)
  const herring = caseData.clues.find((c) => c.suspectId !== caseData.culpritId)!.id
  it.each<[string, boolean, string[], number]>([
    ['every clue against the murderer', true, evidence, 3],
    ['some clues', true, [evidence[0]], 2],
    ['only a red herring', true, [herring], 2],
    ['no clues', true, [], 1],
    ['the wrong suspect', false, evidence, 0],
  ])('gives stars for %s', (_name, correct, found, stars) => {
    expect(rankGame(caseData, correct, found).stars).toBe(stars)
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
