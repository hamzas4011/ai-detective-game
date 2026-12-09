import { describe, expect, it } from 'vitest'
import { cases, getCase } from './loadCases'
import { validateCase } from './validateCase'

const valid = cases[0]

describe('case loading', () => {
  it('loads cases with unique ids', () => {
    expect(cases.length).toBeGreaterThan(0)
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length)
  })
  it('finds a case by id', () => {
    expect(getCase(valid.id)).toBe(valid)
    expect(getCase('nope')).toBeUndefined()
  })
})

describe('validateCase', () => {
  it('accepts a valid case', () => expect(validateCase(valid)).toEqual(valid))
  it.each([
    ['not an object', null],
    ['missing title', { ...valid, title: '' }],
    ['unknown culprit', { ...valid, culpritId: 'nobody' }],
    ['duplicate suspects', { ...valid, suspects: [...valid.suspects, valid.suspects[0]] }],
    ['clue for unknown suspect', { ...valid, clues: [{ id: 'x', text: 'x', suspectId: 'nobody' }] }],
    ['clue known by unknown suspect', { ...valid, clues: [{ ...valid.clues[0], knownBy: ['nobody'] }] }],
    ['no clue for the culprit', { ...valid, clues: valid.clues.filter((c) => c.suspectId !== valid.culpritId) }],
  ])('rejects: %s', (_name, data) => expect(() => validateCase(data)).toThrow())
})
