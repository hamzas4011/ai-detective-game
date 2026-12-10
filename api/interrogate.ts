import { findCase } from '../server/cases.js'
import { getClient } from '../server/client.js'
import { interrogate } from '../server/interrogate.js'
import { parseRequest } from '../server/interrogateRequest.js'
import { allowQuestion } from '../server/limits.js'
import { store } from '../server/store.js'
import type { InterrogationEvent } from '../src/types.js'

function errorResponse(status: number, error: string) {
  return Response.json({ error }, { status })
}

/** Vercel function: POST /api/interrogate. Streams a suspect's answer as one JSON event per line. */
export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null)
  const input = parseRequest(body)
  if (!input) return errorResponse(400, 'Invalid request')

  try {
    const caseData = findCase(input.caseId)
    const suspect = caseData?.suspects.find((s) => s.id === input.suspectId)
    if (!caseData || !suspect) return errorResponse(404, 'Unknown case or suspect')
    if (!(await allowQuestion(store, request, input.gameId, suspect.id))) return errorResponse(429, 'Question limit reached')

    return new Response(toStream(interrogate(getClient(), caseData, suspect, input.messages)), {
      headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    console.error('Interrogation failed:', error)
    return errorResponse(502, 'Could not get a reply')
  }
}

function toStream(events: AsyncGenerator<InterrogationEvent>): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  const encode = (event: InterrogationEvent) => encoder.encode(`${JSON.stringify(event)}\n`)
  return new ReadableStream({
    async pull(controller) {
      try {
        const { done, value } = await events.next()
        if (done) controller.close()
        else controller.enqueue(encode(value))
      } catch (error) {
        // Details go to the server log only, never to the browser.
        console.error('Interrogation failed:', error)
        controller.enqueue(encode({ type: 'error' }))
        controller.close()
      }
    },
    // The player left: stop paying for the rest of the answer.
    async cancel() {
      await events.return(undefined)
    },
  })
}
