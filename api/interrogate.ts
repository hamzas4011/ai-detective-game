import Anthropic from '@anthropic-ai/sdk'
import { MAX_REPLY_LENGTH } from '../src/game/chatLimits.js'
import { findCase } from '../server/cases.js'
import { parseRequest } from '../server/parseRequest.js'
import { buildSystemPrompt } from '../server/prompt.js'

const REFUSAL_REPLY = 'I am not going to answer that.'

let client: Anthropic | undefined

function errorResponse(status: number, error: string) {
  return Response.json({ error }, { status })
}

/** Vercel function: POST /api/interrogate. Plays one suspect's answer with Claude. */
export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null)
  const input = parseRequest(body)
  if (!input) return errorResponse(400, 'Invalid request')

  const caseData = findCase(input.caseId)
  const suspect = caseData?.suspects.find((s) => s.id === input.suspectId)
  if (!caseData || !suspect) return errorResponse(404, 'Unknown case or suspect')

  try {
    // Reads ANTHROPIC_API_KEY from the environment. Two tries fit inside the browser's timeout.
    client ??= new Anthropic({ timeout: 20_000, maxRetries: 1 })
    const message = await client.messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 250,
      // Thinking counts towards max_tokens and could use it all up before the answer.
      thinking: { type: 'disabled' },
      system: buildSystemPrompt(caseData, suspect),
      messages: input.messages.map((m) => ({
        role: m.role === 'player' ? 'user' : 'assistant',
        content: m.text,
      })),
    })
    if (message.stop_reason === 'refusal') return Response.json({ reply: REFUSAL_REPLY })

    const reply = message.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('')
      .trim()
      .slice(0, MAX_REPLY_LENGTH)
    if (reply === '') return errorResponse(502, 'No reply')
    return Response.json({ reply })
  } catch (error) {
    // Details go to the server log only, never to the browser.
    console.error('Interrogation failed:', error)
    if (error instanceof Anthropic.RateLimitError) return errorResponse(503, 'Too busy, try again later')
    return errorResponse(502, 'Could not get a reply')
  }
}
