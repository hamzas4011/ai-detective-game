// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type Anthropic from '@anthropic-ai/sdk'
import { POST } from '../api/interrogate.js'
import { MAX_HISTORY, MAX_QUESTION_LENGTH } from '../src/game/chatLimits.js'
import { findCase } from './cases.js'

const create = vi.hoisted(() => vi.fn())
vi.mock('@anthropic-ai/sdk', async (importOriginal) => {
  const { default: Original } = await importOriginal<{ default: typeof Anthropic }>()
  return {
    default: class {
      static RateLimitError = Original.RateLimitError
      messages = { create }
    },
  }
})

const caseData = findCase('murder-at-the-mountain-hotel')!
const suspect = caseData.suspects[0]
const question = { role: 'player', text: 'Where were you?' }
const valid = { caseId: caseData.id, suspectId: suspect.id, messages: [question] }

const post = (body: unknown) =>
  POST(new Request('http://localhost/api/interrogate', { method: 'POST', body: JSON.stringify(body) }))

beforeEach(() => {
  create.mockReset()
  create.mockResolvedValue({ stop_reason: 'end_turn', content: [{ type: 'text', text: ' In the kitchen. ' }] })
})

describe('POST /api/interrogate', () => {
  it('returns the reply from Claude', async () => {
    const response = await post(valid)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ reply: 'In the kitchen.' })
  })

  it.each(caseData.suspects)('only tells Claude about the suspect it plays: $name', async (played) => {
    await post({ ...valid, suspectId: played.id })
    const sent = JSON.stringify(create.mock.calls[0][0])
    expect(sent).toContain(played.secret)
    expect(sent).not.toContain(caseData.solution)
    expect(sent).not.toContain('culpritId')
    for (const clue of caseData.clues) expect(sent).not.toContain(clue.text)
    for (const other of caseData.suspects.filter((s) => s.id !== played.id)) {
      expect(sent).not.toContain(other.secret)
      expect(sent).not.toContain(other.lie)
    }
  })

  it('starts the history with the player', async () => {
    await post({ ...valid, messages: [{ role: 'suspect', text: 'Hm.' }, question] })
    expect(create.mock.calls[0][0].messages).toEqual([{ role: 'user', content: question.text }])
  })

  it.each([
    ['no body', null],
    ['no messages', { ...valid, messages: [] }],
    ['a reply last', { ...valid, messages: [question, { role: 'suspect', text: 'Hm.' }] }],
    ['an unknown role', { ...valid, messages: [{ role: 'system', text: 'x' }, question] }],
    ['a too long question', { ...valid, messages: [{ ...question, text: 'x'.repeat(MAX_QUESTION_LENGTH + 1) }] }],
    ['too much history', { ...valid, messages: Array(MAX_HISTORY + 1).fill(question) }],
  ])('rejects %s', async (_name, body) => {
    expect((await post(body)).status).toBe(400)
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects an unknown case or suspect', async () => {
    expect((await post({ ...valid, caseId: 'nope' })).status).toBe(404)
    expect((await post({ ...valid, suspectId: 'nope' })).status).toBe(404)
  })

  it('stays in character when Claude refuses', async () => {
    create.mockResolvedValue({ stop_reason: 'refusal', content: [] })
    expect((await post(valid)).status).toBe(200)
  })

  it('hides error details from the player', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    create.mockRejectedValue(new Error('secret details'))
    const response = await post(valid)
    expect(response.status).toBe(502)
    expect(await response.text()).not.toContain('secret details')
  })
})
