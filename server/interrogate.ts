import type Anthropic from '@anthropic-ai/sdk'
import type { Case, ChatMessage, InterrogationEvent, Suspect } from '../src/types.js'
import { MODEL } from './client.js'
import { buildHistory } from './history.js'
import { buildSystemPrompt } from './prompt.js'
import { clueForSuggestion, runTool, tools } from './tools.js'

const MAX_TURNS = 3
export const REFUSAL_REPLY = 'I am not going to answer that.'

/**
 * Tidies a reply in case Claude breaks the rules anyway: actions between asterisks,
 * the speaker's name before the line, or quotation marks around it.
 */
export function cleanReply(text: string, name: string): string {
  const names = [name, name.split(' ')[0]].map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  return text
    .replace(/\*[^*]*\*/g, ' ')
    .replace(new RegExp(`^\\s*(${names})\\s*:`), '')
    .trim()
    .replace(/^"([^"]*)"$/, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * A clicked suggestion with a clue makes Claude write the clue down first, then speak with no tools.
 * Its prompt says to call register_clue before speaking: when it could not, it talked about wanting to.
 */
function toolChoice(turn: number, forced: boolean): Anthropic.ToolChoice {
  if (forced) return turn === 1 ? { type: 'tool', name: 'register_clue' } : { type: 'none' }
  return { type: turn === MAX_TURNS ? 'none' : 'auto' }
}

/** Plays one answer from a suspect. Throws if there is no answer. */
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
      // Written as part of the scene: a note about tools made Claude talk about the note out loud.
      text: `<this_question>The detective has hit on something you know: ${forced.text} You let it slip in your answer, reluctantly.</this_question>`,
    })
  }
  const found = new Set<string>()
  let reply = ''

  // Normally one turn. A tool call needs another one, where Claude sees the result.
  for (let turn = 1; turn <= MAX_TURNS; turn++) {
    const message = await client.messages
      .stream({
        model: MODEL,
        max_tokens: 300,
        // Thinking counts towards max_tokens and could use it all up before the answer.
        thinking: { type: 'disabled' },
        system,
        tools,
        tool_choice: toolChoice(turn, forced !== undefined),
        messages,
      })
      .finalMessage()

    const text = message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
    if (message.stop_reason !== 'tool_use') {
      reply = message.stop_reason === 'refusal' && text.trim() === '' ? REFUSAL_REPLY : text
      break
    }

    // Text before a tool call is Claude planning out loud ("I should register the clue"),
    // so it is never shown. The answer comes in the next turn.
    const calls = message.content.filter((b) => b.type === 'tool_use')
    const results: Anthropic.ToolResultBlockParam[] = []
    for (const call of calls) {
      const { result, clueId } = runTool(call, caseData, suspect)
      results.push(result)
      if (clueId && !found.has(clueId)) {
        found.add(clueId)
        yield { type: 'clue', clueId }
      }
    }
    messages.push({ role: 'assistant', content: calls }, { role: 'user', content: results })
  }

  reply = cleanReply(reply, suspect.name)
  if (reply === '') throw new Error('Claude gave no answer')
  // Sent whole: it is only a sentence or two, and nothing unchecked reaches the player.
  yield { type: 'text', text: reply }
  // Only after a real answer: if Claude fails, the browser's backup reply reveals the clue instead.
  if (forced && !found.has(forced.id)) yield { type: 'clue', clueId: forced.id }
  yield { type: 'done' }
}
