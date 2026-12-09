import type { ChatMessage, InterrogationEvent } from '../types'

const TIMEOUT_MS = 55_000

export class LimitError extends Error {}

export interface ReplyRequest {
  caseId: string
  suspectId: string
  gameId: string
  messages: ChatMessage[]
}

export interface ReplyHandlers {
  onText: (text: string) => void
  onClue: (clueId: string) => void
}

/** Asks our own server, which talks to Claude. Resolves with the whole reply, or throws. */
export async function getSuspectReply(request: ReplyRequest, { onText, onClue }: ReplyHandlers): Promise<string> {
  const response = await fetch('/api/interrogate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (response.status === 429) throw new LimitError('Question limit reached')
  if (!response.ok || !response.body) throw new Error(`Interrogation failed with status ${response.status}`)

  let reply = ''
  for await (const line of readLines(response.body)) {
    const event = JSON.parse(line) as InterrogationEvent
    if (event.type === 'text') {
      reply += event.text
      onText(event.text)
    } else if (event.type === 'clue') {
      onClue(event.clueId)
    } else if (event.type === 'done' && reply.trim() !== '') {
      return reply.trim()
    } else {
      break
    }
  }
  // The stream broke off, so we cannot trust that the reply is complete.
  throw new Error('The reply was not completed')
}

/** Network chunks can end anywhere, so collect text until there is a whole line. */
async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    yield* lines
  }
}
