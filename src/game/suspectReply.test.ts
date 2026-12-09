import { describe, expect, it, vi } from 'vitest'
import { getSuspectReply, LimitError } from './suspectReply'

const request = { caseId: 'c', suspectId: 's', gameId: 'g', messages: [] }

function respondWith(...chunks: string[]) {
  const body = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk))
      controller.close()
    },
  })
  vi.stubGlobal('fetch', async () => new Response(body))
  const handlers = { onText: vi.fn(), onClue: vi.fn() }
  return { handlers, reply: getSuspectReply(request, handlers) }
}

describe('getSuspectReply', () => {
  it('reads events that are split across chunks', async () => {
    const { handlers, reply } = respondWith(
      '{"type":"text","te',
      'xt":"At "}\n{"type":"clue","clueId":"key"}\n',
      '{"type":"text","text":"home"}\n{"type":"done"}\n',
    )
    expect(await reply).toBe('At home')
    expect(handlers.onText.mock.calls).toEqual([['At '], ['home']])
    expect(handlers.onClue).toHaveBeenCalledWith('key')
  })
  it.each([
    ['breaks off', '{"type":"text","text":"At"}\n'],
    ['reports an error', '{"type":"text","text":"At"}\n{"type":"error"}\n'],
    ['is empty', '{"type":"done"}\n'],
  ])('throws when the stream %s', async (_name, chunk) => {
    await expect(respondWith(chunk).reply).rejects.toThrow()
  })
  it('recognises the question limit', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 429 }))
    await expect(getSuspectReply(request, { onText: vi.fn(), onClue: vi.fn() })).rejects.toBeInstanceOf(LimitError)
  })
})
