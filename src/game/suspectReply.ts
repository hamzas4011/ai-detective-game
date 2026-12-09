import type { ChatMessage } from '../types'
import { MAX_HISTORY } from './chatLimits'

const TIMEOUT_MS = 45_000

/** Asks our own server, which talks to Claude. Throws if there is no usable reply. */
export async function getSuspectReply(caseId: string, suspectId: string, messages: ChatMessage[]): Promise<string> {
  const response = await fetch('/api/interrogate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ caseId, suspectId, messages: messages.slice(-MAX_HISTORY) }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`Interrogation failed with status ${response.status}`)
  const data: { reply?: unknown } = await response.json()
  if (typeof data.reply !== 'string' || data.reply === '') throw new Error('The server sent no reply')
  return data.reply
}
