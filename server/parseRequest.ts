import { MAX_HISTORY, MAX_QUESTION_LENGTH, MAX_REPLY_LENGTH } from '../src/game/chatLimits.js'
import type { ChatMessage } from '../src/types.js'

export interface InterrogateRequest {
  caseId: string
  suspectId: string
  messages: ChatMessage[]
}

function isMessage(value: unknown): value is ChatMessage {
  if (typeof value !== 'object' || value === null) return false
  const { role, text } = value as Record<string, unknown>
  if (typeof text !== 'string' || text.trim() === '') return false
  if (role === 'player') return text.length <= MAX_QUESTION_LENGTH
  return role === 'suspect' && text.length <= MAX_REPLY_LENGTH
}

/** Anyone can call the API, so nothing in the body is trusted. Returns null if it is invalid. */
export function parseRequest(body: unknown): InterrogateRequest | null {
  if (typeof body !== 'object' || body === null) return null
  const { caseId, suspectId, messages } = body as Record<string, unknown>
  if (typeof caseId !== 'string' || typeof suspectId !== 'string') return null
  if (!Array.isArray(messages) || messages.length > MAX_HISTORY || !messages.every(isMessage)) return null
  if (messages.at(-1)?.role !== 'player') return null
  // Claude needs the conversation to start with the player, but the cut can land on a reply.
  const start = messages.findIndex((m) => m.role === 'player')
  return { caseId, suspectId, messages: messages.slice(start) }
}
