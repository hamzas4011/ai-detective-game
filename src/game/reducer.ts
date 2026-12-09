import type { ChatMessage, GamePhase } from '../types'

export const MAX_QUESTIONS = 30

export interface Accusation {
  suspectId: string
  reasoning: string
}

export interface GameState {
  phase: GamePhase
  selectedSuspectId: string | null
  /** One conversation per suspect, keyed by suspect id. */
  chats: Record<string, ChatMessage[]>
  questionsUsed: number
  /** The question we are waiting for an answer to. */
  pending: { requestId: string; suspectId: string } | null
  /** The last question, if it could not be answered. The player can try it again. */
  failed: { suspectId: string; text: string } | null
  accusation: Accusation | null
}

export type GameAction =
  | { type: 'start' }
  | { type: 'selectSuspect'; suspectId: string }
  | { type: 'ask'; requestId: string; text: string }
  | { type: 'reply'; requestId: string; text: string }
  | { type: 'askFailed'; requestId: string }
  | { type: 'openAccusation' }
  | { type: 'resumeInterrogation' }
  | { type: 'accuse'; accusation: Accusation }
  | { type: 'restart' }

export const initialState: GameState = {
  phase: 'start',
  selectedSuspectId: null,
  chats: {},
  questionsUsed: 0,
  pending: null,
  failed: null,
  accusation: null,
}

function addMessage(state: GameState, suspectId: string, message: ChatMessage) {
  return { ...state.chats, [suspectId]: [...(state.chats[suspectId] ?? []), message] }
}

/** Also used by the UI, so that "can I ask?" is only defined once. */
export function canAsk(state: GameState): boolean {
  return (
    state.phase === 'interrogation' &&
    state.selectedSuspectId !== null &&
    state.pending === null &&
    state.questionsUsed < MAX_QUESTIONS
  )
}

/** start -> interrogation <-> accusation -> end. Invalid actions return the same state. */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'start':
      return state.phase === 'start' ? { ...state, phase: 'interrogation' } : state

    case 'selectSuspect':
      return state.phase === 'interrogation' ? { ...state, selectedSuspectId: action.suspectId } : state

    case 'ask': {
      const text = action.text.trim()
      const suspectId = state.selectedSuspectId
      if (!canAsk(state) || suspectId === null || text === '') return state
      return {
        ...state,
        chats: addMessage(state, suspectId, { role: 'player', text }),
        questionsUsed: state.questionsUsed + 1,
        pending: { requestId: action.requestId, suspectId },
        failed: null,
      }
    }

    case 'reply':
      // A late reply from a finished or restarted game has another id and is dropped.
      if (state.pending?.requestId !== action.requestId) return state
      return {
        ...state,
        chats: addMessage(state, state.pending.suspectId, { role: 'suspect', text: action.text }),
        pending: null,
      }

    case 'askFailed': {
      if (state.pending?.requestId !== action.requestId) return state
      // Take the question back, so a technical error does not cost the player anything.
      const { suspectId } = state.pending
      const chat = state.chats[suspectId]
      return {
        ...state,
        chats: { ...state.chats, [suspectId]: chat.slice(0, -1) },
        questionsUsed: state.questionsUsed - 1,
        pending: null,
        failed: { suspectId, text: chat[chat.length - 1].text },
      }
    }

    case 'openAccusation':
      return state.phase === 'interrogation' ? { ...state, phase: 'accusation' } : state

    case 'resumeInterrogation':
      return state.phase === 'accusation' ? { ...state, phase: 'interrogation' } : state

    case 'accuse':
      return state.phase === 'accusation'
        ? { ...state, phase: 'end', accusation: action.accusation, pending: null }
        : state

    case 'restart':
      return state.phase === 'end' ? initialState : state
  }
}
