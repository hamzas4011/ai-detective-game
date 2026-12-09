// @vitest-environment node
import type Anthropic from '@anthropic-ai/sdk'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findCase, cases } from './cases.js'
import { checkGeneratedCase, getTodaysCase, today } from './dailyCase.js'
import { createMemoryStore, store } from './store.js'

const good = cases.find((c) => c.id === 'the-last-curtain')!
const create = vi.fn()
const client = { messages: { create } } as unknown as Anthropic
const write = (data: unknown) =>
  create.mockResolvedValueOnce({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(data) }] })

beforeEach(() => {
  create.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('getTodaysCase', () => {
  it('writes the case once and gives everyone the same', async () => {
    const memory = createMemoryStore()
    write(good)
    const first = await getTodaysCase(client, memory)
    expect(first?.id).toBe(`daily-${today()}`)
    expect(await getTodaysCase(client, memory)).toEqual(first)
    expect(create).toHaveBeenCalledTimes(1)
  })
  it('tries again when the case is not valid', async () => {
    write({ ...good, culpritId: 'nobody' })
    write(good)
    expect(await getTodaysCase(client, createMemoryStore())).toBeDefined()
  })
  it('gives up after two bad cases and waits', async () => {
    const memory = createMemoryStore()
    write({})
    write({})
    expect(await getTodaysCase(client, memory)).toBeUndefined()
    expect(await getTodaysCase(client, memory)).toBeUndefined()
    expect(create).toHaveBeenCalledTimes(2)
  })
})

it('finds a daily case by id', async () => {
  write(good)
  const daily = await getTodaysCase(client, store)
  expect(await findCase(`daily-${today()}`)).toEqual(daily)
  expect(await findCase('daily-2000-01-01')).toBeUndefined()
})

describe('checkGeneratedCase', () => {
  it.each([
    ['too few suspects', { ...good, suspects: good.suspects.slice(0, 2) }],
    ['one clue about the murderer', { ...good, clues: good.clues.slice(1) }],
    ['no clue about a suspect', { ...good, clues: good.clues.slice(0, 3) }],
    ['a strange id', { ...good, clues: good.clues.map((c, i) => (i === 0 ? { ...c, id: 'Two words' } : c)) }],
    ['a long text', { ...good, solution: 'x'.repeat(601) }],
    ['nothing', null],
  ])('rejects %s', (_name, data) => expect(() => checkGeneratedCase(data, '2026-01-31')).toThrow())
})
