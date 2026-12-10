import { describe, expect, it } from 'vitest'
import { QUESTIONS_PER_SUSPECT } from './chatLimits'
import { gameReducer, initialState, questionsLeft, type GameAction, type GameState } from './reducer'

const run = (actions: GameAction[], from: GameState = initialState) => actions.reduce(gameReducer, from)
const accuse: GameAction = { type: 'accuse', accusation: { suspectId: 'a', reasoning: 'because' } }
const ask: GameAction = { type: 'ask', requestId: '1', text: ' Where were you? ' }

const interrogating = run([{ type: 'start', gameId: 'g' }, { type: 'selectSuspect', suspectId: 'a' }])
const accusing = run([{ type: 'openAccusation' }], interrogating)
const ended = run([accuse], accusing)

describe('phases', () => {
  it('goes from start to end', () => {
    expect(interrogating.phase).toBe('interrogation')
    expect(accusing.phase).toBe('accusation')
    expect(ended.phase).toBe('end')
    expect(ended.accusation?.suspectId).toBe('a')
  })
  it('can return to the interrogation', () => {
    expect(run([{ type: 'resumeInterrogation' }], accusing)).toEqual(interrogating)
  })
  it.each([
    ['the end', ended],
    ['mid-game', run([ask], interrogating)],
    ['the accusation', accusing],
  ])('restarts with a clean state from %s', (_name, from) => {
    expect(run([{ type: 'restart' }], from)).toEqual(initialState)
  })

  const invalid: [string, GameState, GameAction][] = [
    ['start twice', interrogating, { type: 'start', gameId: 'g' }],
    ['select before start', initialState, { type: 'selectSuspect', suspectId: 'a' }],
    ['ask before start', initialState, ask],
    ['ask during accusation', accusing, ask],
    ['ask after the end', ended, ask],
    ['accusation before start', initialState, { type: 'openAccusation' }],
    ['accuse during interrogation', interrogating, accuse],
    ['resume after the end', ended, { type: 'resumeInterrogation' }],
    ['accuse twice', ended, accuse],
    ['restart before start', initialState, { type: 'restart' }],
  ]
  it.each(invalid)('ignores: %s', (_name, state, action) => {
    expect(gameReducer(state, action)).toBe(state)
  })
})

describe('questions', () => {
  it('stores the trimmed question and counts it', () => {
    const state = run([ask], interrogating)
    expect(state.chats.a).toEqual([{ role: 'player', text: 'Where were you?' }])
    expect(state.questionsUsed).toBe(1)
  })
  it('ignores an empty question', () => {
    expect(gameReducer(interrogating, { ...ask, text: '  ' })).toBe(interrogating)
  })
  it('needs a selected suspect', () => {
    const state = run([{ type: 'start', gameId: 'g' }])
    expect(gameReducer(state, ask)).toBe(state)
  })
  it('allows one question at a time', () => {
    const state = run([ask], interrogating)
    expect(gameReducer(state, { ...ask, requestId: '2' })).toBe(state)
  })
  it('stops at the limit for one suspect, but not for the others', () => {
    let state = interrogating
    for (let i = 1; i <= QUESTIONS_PER_SUSPECT; i++) {
      state = run([{ ...ask, requestId: `${i}` }, { type: 'reply', requestId: `${i}`, text: 'No.' }], state)
    }
    expect(questionsLeft(state, 'a')).toBe(0)
    expect(gameReducer(state, { ...ask, requestId: 'x' })).toBe(state)
    const other = run([{ type: 'selectSuspect', suspectId: 'b' }, { ...ask, requestId: 'y' }], state)
    expect(questionsLeft(other, 'b')).toBe(QUESTIONS_PER_SUSPECT - 1)
    expect(other.questionsUsed).toBe(QUESTIONS_PER_SUSPECT + 1)
  })
  it('gives the reply to the suspect who was asked, even after switching', () => {
    const state = run(
      [ask, { type: 'selectSuspect', suspectId: 'b' }, { type: 'reply', requestId: '1', text: 'At home' }],
      interrogating,
    )
    expect(state.chats.a[1]).toEqual({ role: 'suspect', text: 'At home' })
    expect(state.chats.b).toBeUndefined()
    expect(state.pending).toBeNull()
  })
  it('collects the reply while it is streamed', () => {
    const chunk: GameAction = { type: 'replyChunk', requestId: '1', text: 'At ' }
    const state = run([ask, chunk, { ...chunk, text: 'home' }], interrogating)
    expect(state.pending?.text).toBe('At home')
    expect(gameReducer(state, { ...chunk, requestId: 'old' })).toBe(state)
  })
  it('adds each clue once', () => {
    const find: GameAction = { type: 'findClue', requestId: '1', clueId: 'key' }
    expect(run([ask, find, find], interrogating).clues).toEqual(['key'])
    expect(run([find], interrogating).clues).toEqual([])
  })
  it('marks the reply that revealed a new clue', () => {
    const find: GameAction = { type: 'findClue', requestId: '1', clueId: 'key' }
    const reply: GameAction = { type: 'reply', requestId: '1', text: 'Oh.' }
    expect(run([ask, find, reply], interrogating).chats.a.at(-1)?.newClueId).toBe('key')
    const again = run([{ ...ask, requestId: '2' }, { ...find, requestId: '2' }, { ...reply, requestId: '2' }], run([ask, find, reply], interrogating))
    expect(again.chats.a.at(-1)?.newClueId).toBeUndefined()
  })
  it('takes a failed question back and remembers it', () => {
    const state = run([ask, { type: 'askFailed', requestId: '1', reason: 'error' }], interrogating)
    expect(state.chats.a).toEqual([])
    expect(state.questionsUsed).toBe(0)
    expect(state.pending).toBeNull()
    expect(state.failed).toEqual({ suspectId: 'a', text: 'Where were you?', reason: 'error' })
    expect(run([{ ...ask, requestId: '2' }], state).failed).toBeNull()
  })
  it('ignores a failure of an old question', () => {
    const state = run([ask], interrogating)
    expect(gameReducer(state, { type: 'askFailed', requestId: 'old', reason: 'error' })).toBe(state)
  })
  it('ignores a reply to an old question', () => {
    const state = run([ask], interrogating)
    expect(gameReducer(state, { type: 'reply', requestId: 'old', text: 'x' })).toBe(state)
    expect(gameReducer(ended, { type: 'reply', requestId: '1', text: 'x' })).toBe(ended)
  })
})
