import type { ChatMessage, GamePhase } from '../types'
import { QUESTIONS_PER_SUSPECT } from './chatLimits'

export interface Accusation {
  suspectId: string
  reasoning: string
}

export type FailReason = 'error' | 'limit'

export interface GameState {
  phase: GamePhase
  /** Lets the server limit the number of questions per game. */
  gameId: string | null
  selectedSuspectId: string | null
  /** One conversation per suspect, keyed by suspect id. */
  chats: Record<string, ChatMessage[]>
  /** In the whole game. The limit is per suspect: see questionsLeft. */
  questionsUsed: number
  /** The question we are waiting for an answer to. `text` is the part of the answer received so far. */
  pending: { requestId: string; suspectId: string; text: string; newClueId?: string } | null
  /** The last question, if it could not be answered. The player can try it again. */
  failed: { suspectId: string; text: string; clueId?: string; reason: FailReason } | null
  /** Ids of the clues in the notebook. */
  clues: string[]
  accusation: Accusation | null
}

export type GameAction =
  | { type: 'start'; gameId: string }
  | { type: 'selectSuspect'; suspectId: string }
  | { type: 'ask'; requestId: string; text: string; clueId?: string }
  | { type: 'replyChunk'; requestId: string; text: string }
  | { type: 'findClue'; requestId: string; clueId: string }
  | { type: 'reply'; requestId: string; text: string; backup?: boolean }
  | { type: 'askFailed'; requestId: string; reason: FailReason }
  | { type: 'openAccusation' }
  | { type: 'resumeInterrogation' }
  | { type: 'accuse'; accusation: Accusation }
  | { type: 'restart' }

export const initialState: GameState = {
  phase: 'start',
  gameId: null,
  selectedSuspectId: null,
  chats: {},
  questionsUsed: 0,
  pending: null,
  failed: null,
  clues: [],
  accusation: null,
}

function addMessage(state: GameState, suspectId: string, message: ChatMessage) {
  return { ...state.chats, [suspectId]: [...(state.chats[suspectId] ?? []), message] }
}

/** A failed question is taken back out of the chat, so it is not counted. */
export function questionsLeft(state: GameState, suspectId: string): number {
  const asked = (state.chats[suspectId] ?? []).filter((m) => m.role === 'player').length
  return Math.max(0, QUESTIONS_PER_SUSPECT - asked)
}

/** Also used by the UI, so that "can I ask?" is only defined once. */
export function canAsk(state: GameState): boolean {
  return (
    state.phase === 'interrogation' &&
    state.selectedSuspectId !== null &&
    state.pending === null &&
    questionsLeft(state, state.selectedSuspectId) > 0
  )
}

/** start -> interrogation <-> accusation -> end. Invalid actions return the same state. */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'start':
      return state.phase === 'start' ? { ...state, phase: 'interrogation', gameId: action.gameId } : state

    case 'selectSuspect':
      return state.phase === 'interrogation' ? { ...state, selectedSuspectId: action.suspectId } : state

    case 'ask': {
      const text = action.text.trim()
      const suspectId = state.selectedSuspectId
      if (!canAsk(state) || suspectId === null || text === '') return state
      const message: ChatMessage = { role: 'player', text }
      if (action.clueId) message.clueId = action.clueId
      return {
        ...state,
        chats: addMessage(state, suspectId, message),
        questionsUsed: state.questionsUsed + 1,
        pending: { requestId: action.requestId, suspectId, text: '' },
        failed: null,
      }
    }

    case 'replyChunk':
      if (state.pending?.requestId !== action.requestId) return state
      return { ...state, pending: { ...state.pending, text: state.pending.text + action.text } }

    case 'findClue':
      if (state.pending?.requestId !== action.requestId || state.clues.includes(action.clueId)) return state
      return { ...state, clues: [...state.clues, action.clueId], pending: { ...state.pending, newClueId: action.clueId } }

    case 'reply': {
      // A late reply from a finished or restarted game has another id and is dropped.
      if (state.pending?.requestId !== action.requestId) return state
      const reply: ChatMessage = { role: 'suspect', text: action.text }
      if (action.backup) reply.backup = true
      if (state.pending.newClueId) reply.newClueId = state.pending.newClueId
      return {
        ...state,
        chats: addMessage(state, state.pending.suspectId, reply),
        pending: null,
      }
    }

    case 'askFailed': {
      if (state.pending?.requestId !== action.requestId) return state
      // Take the question back, so a technical error does not cost the player anything.
      const { suspectId } = state.pending
      const chat = state.chats[suspectId]
      const { text, clueId } = chat[chat.length - 1]
      return {
        ...state,
        chats: { ...state.chats, [suspectId]: chat.slice(0, -1) },
        questionsUsed: state.questionsUsed - 1,
        pending: null,
        failed: { suspectId, text, clueId, reason: action.reason },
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

    // Also mid-game, so a player who is stuck can start over.
    case 'restart':
      return state.phase === 'start' ? state : initialState
  }
}
