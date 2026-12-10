import type Anthropic from '@anthropic-ai/sdk'
import type { Case, ChatMessage, InterrogationEvent, Suspect } from '../src/types.js'
import { MODEL } from './client.js'
import { buildHistory } from './history.js'
import { buildSystemPrompt } from './prompt.js'
import { clueForSuggestion, runTool, tools } from './tools.js'

const MAX_TURNS = 3
export const REFUSAL_REPLY = 'I am not going to answer that.'

/** Plays one answer from a suspect, piece by piece. Throws if there is no answer. */
export async function* interrogate(
  client: Anthropic,
  caseData: Case,
  suspect: Suspect,
  chat: ChatMessage[],
): AsyncGenerator<InterrogationEvent> {
  const messages = buildHistory(caseData, chat)
  const forced = clueForSuggestion(caseData, suspect, chat.at(-1))
  const system: Anthropic.TextBlockParam[] = [
    // Identical for every question to this suspect, so it is cached and costs less.
    { type: 'text', text: buildSystemPrompt(caseData, suspect), cache_control: { type: 'ephemeral' } },
  ]
  // A separate block after the cached one, so the cache still works. Never part of what the player wrote.
  if (forced) {
    system.push({
      type: 'text',
      text: `In this answer, let this fact slip, reluctantly and in your own words: ${forced.text} It is already written down, so do not call register_clue for it.`,
    })
  }
  const found = new Set<string>()
  let spoken = ''

  // Normally one turn. A tool call needs another one, where Claude sees the result.
  for (let turn = 1; turn <= MAX_TURNS; turn++) {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 300,
      // Thinking counts towards max_tokens and could use it all up before the answer.
      thinking: { type: 'disabled' },
      system,
      tools,
      tool_choice: { type: turn === MAX_TURNS ? 'none' : 'auto' },
      messages,
    })

    let firstText = true
    for await (const event of stream) {
      if (event.type !== 'content_block_delta' || event.delta.type !== 'text_delta') continue
      const text = firstText && spoken !== '' ? ` ${event.delta.text}` : event.delta.text
      firstText = false
      spoken += text
      yield { type: 'text', text }
    }

    const message = await stream.finalMessage()
    if (message.stop_reason === 'refusal' && spoken.trim() === '') {
      spoken = REFUSAL_REPLY
      yield { type: 'text', text: REFUSAL_REPLY }
    }
    if (message.stop_reason !== 'tool_use') break

    const results: Anthropic.ToolResultBlockParam[] = []
    let needsResult = spoken.trim() === ''
    for (const block of message.content) {
      if (block.type !== 'tool_use') continue
      const { result, clueId } = runTool(block, caseData, suspect)
      results.push(result)
      if (clueId && !found.has(clueId)) {
        found.add(clueId)
        yield { type: 'clue', clueId }
      }
      if (block.name === 'get_alibi') needsResult = true
    }
    // The suspect has already answered and only wrote down a clue: no need to pay for another turn.
    if (!needsResult) break
    messages.push({ role: 'assistant', content: message.content }, { role: 'user', content: results })
  }

  if (spoken.trim() === '') throw new Error('Claude gave no answer')
  // Only after a real answer: if Claude fails, the browser's backup reply reveals the clue instead.
  if (forced && !found.has(forced.id)) yield { type: 'clue', clueId: forced.id }
  yield { type: 'done' }
}
