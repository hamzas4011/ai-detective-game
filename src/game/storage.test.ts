import { describe, expect, it } from 'vitest'
import { cases } from './loadCases'
import { gameReducer, initialState, type GameAction } from './reducer'
import { loadGame, saveGame } from './storage'

const caseData = cases[0]
const suspectId = caseData.suspects[0].id
const actions: GameAction[] = [
  { type: 'start', gameId: 'g' },
  { type: 'selectSuspect', suspectId },
  { type: 'ask', requestId: '1', text: 'Hello?' },
]
const waiting = actions.reduce(gameReducer, initialState)

describe('saved games', () => {
  it('starts fresh without a saved game', () => expect(loadGame(caseData)).toBe(initialState))
  it('resumes a game', () => {
    saveGame(caseData.id, gameReducer(waiting, { type: 'reply', requestId: '1', text: 'Yes?' }))
    const game = loadGame(caseData)
    expect(game.questionsUsed).toBe(1)
    expect(game.chats[suspectId]).toHaveLength(2)
  })
  it('does not count a question without an answer', () => {
    saveGame(caseData.id, waiting)
    const game = loadGame(caseData)
    expect(game.questionsUsed).toBe(0)
    expect(game.chats[suspectId]).toEqual([])
    expect(game.pending).toBeNull()
  })
  it('forgets a restarted game', () => {
    saveGame(caseData.id, waiting)
    saveGame(caseData.id, initialState)
    expect(loadGame(caseData)).toBe(initialState)
  })
  it.each([
    'not json',
    '{}',
    '[]',
    JSON.stringify({ ...waiting, chats: { nobody: [] } }),
    JSON.stringify({ ...waiting, phase: 'end' }),
  ])('ignores broken data: %s', (data) => {
    localStorage.setItem(`ai-detective:${caseData.id}`, data)
    expect(loadGame(caseData)).toBe(initialState)
  })
})
