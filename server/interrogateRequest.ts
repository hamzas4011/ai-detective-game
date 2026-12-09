import { MAX_MESSAGES, MAX_QUESTION_LENGTH, MAX_REPLY_LENGTH } from '../src/game/chatLimits.js'
import type { ChatMessage } from '../src/types.js'

export interface InterrogateRequest {
  caseId: string
  suspectId: string
  gameId: string
  messages: ChatMessage[]
}

const ID = /^[\w-]{1,64}$/
const isId = (value: unknown): value is string => typeof value === 'string' && ID.test(value)

function isMessage(value: unknown): value is ChatMessage {
  if (typeof value !== 'object' || value === null) return false
  const { role, text, clueId } = value as Record<string, unknown>
  if (typeof text !== 'string' || text.trim() === '') return false
  if (role === 'suspect') return text.length <= MAX_REPLY_LENGTH
  if (role !== 'player') return false
  // The text of a shown clue is replaced with the one from the case, so only its size matters.
  if (clueId !== undefined) return isId(clueId) && text.length <= MAX_REPLY_LENGTH
  return text.length <= MAX_QUESTION_LENGTH
}

/** Anyone can call the API, so nothing in the body is trusted. Returns null if it is invalid. */
export function parseRequest(body: unknown): InterrogateRequest | null {
  if (typeof body !== 'object' || body === null) return null
  const { caseId, suspectId, gameId, messages } = body as Record<string, unknown>
  if (!isId(caseId) || !isId(suspectId) || !isId(gameId)) return null
  if (!Array.isArray(messages) || messages.length > MAX_MESSAGES || !messages.every(isMessage)) return null
  if (messages.at(-1)?.role !== 'player') return null
  return { caseId, suspectId, gameId, messages }
}
