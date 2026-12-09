import type { Case, ChatMessage } from '../types'
import { gameReducer, initialState, type GameState } from './reducer'

const keyFor = (caseId: string) => `ai-detective:${caseId}`

export function saveGame(caseId: string, state: GameState) {
  // A reply cannot be resumed after a reload, so an unanswered question is not counted.
  const { requestId } = state.pending ?? {}
  const saved = requestId ? gameReducer(state, { type: 'askFailed', requestId, reason: 'error' }) : state
  try {
    if (state.phase === 'start') localStorage.removeItem(keyFor(caseId))
    else localStorage.setItem(keyFor(caseId), JSON.stringify(saved))
  } catch {
    // Storage can be full or blocked. The game works without it.
  }
}

/** Returns the saved game, or a new one if there is none or it does not fit the case any more. */
export function loadGame(caseData: Case): GameState {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(keyFor(caseData.id)) ?? 'null')
    if (isValid(saved, caseData)) {
      return { ...initialState, ...saved, selectedSuspectId: null, pending: null, failed: null }
    }
  } catch {
    // Blocked storage or broken JSON.
  }
  return initialState
}

type SavedGame = Pick<GameState, 'phase' | 'gameId' | 'chats' | 'questionsUsed' | 'clues' | 'accusation'>

function isMessage(value: unknown): value is ChatMessage {
  if (typeof value !== 'object' || value === null) return false
  const { role, text } = value as Partial<ChatMessage>
  return (role === 'player' || role === 'suspect') && typeof text === 'string'
}

function isValid(value: unknown, caseData: Case): value is SavedGame {
  if (typeof value !== 'object' || value === null) return false
  const { phase, gameId, chats, questionsUsed, clues, accusation } = value as Partial<SavedGame>
  const isSuspect = (id: string) => caseData.suspects.some((s) => s.id === id)
  if (phase !== 'interrogation' && phase !== 'accusation' && phase !== 'end') return false
  if (typeof gameId !== 'string' || !Number.isInteger(questionsUsed)) return false
  if (typeof chats !== 'object' || chats === null) return false
  if (!Object.entries(chats).every(([id, chat]) => isSuspect(id) && Array.isArray(chat) && chat.every(isMessage))) {
    return false
  }
  if (!Array.isArray(clues) || !clues.every((id) => caseData.clues.some((c) => c.id === id))) return false
  if (phase !== 'end') return true
  return accusation != null && isSuspect(accusation.suspectId) && typeof accusation.reasoning === 'string'
}
