import type Anthropic from '@anthropic-ai/sdk'
import type { Case, ChatMessage, Clue, Suspect } from '../src/types.js'

/** The clues a suspect can reveal. */
export function cluesKnownBy(caseData: Case, suspect: Suspect): Clue[] {
  return caseData.clues.filter((c) => c.suspectId === suspect.id || c.knownBy?.includes(suspect.id))
}

/**
 * A suggested question that comes with a clue always reveals it, so clicking one is never wasted.
 * The suggestions are public, so the player learns nothing they could not click anyway.
 */
export function clueForSuggestion(caseData: Case, suspect: Suspect, question: ChatMessage | undefined): Clue | undefined {
  if (question?.role !== 'player' || question.clueId) return undefined
  const clueId = suspect.suggestions?.find((s) => s.question === question.text)?.clueId
  return cluesKnownBy(caseData, suspect).find((c) => c.id === clueId)
}

export const tools: Anthropic.Tool[] = [
  {
    name: 'register_clue',
    description:
      "Writes a piece of evidence in the detective's notebook. Call it when your answer gives away one of the facts listed under <evidence>.",
    input_schema: {
      type: 'object',
      properties: { clue_id: { type: 'string', description: 'The id from the <evidence> list' } },
      required: ['clue_id'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_alibi',
    description:
      "Looks up what another suspect has told the police about where they were. Call it when the detective asks you about another suspect's alibi.",
    input_schema: {
      type: 'object',
      properties: { suspect_id: { type: 'string', description: 'The id from the <people> list' } },
      required: ['suspect_id'],
      additionalProperties: false,
    },
  },
]

export interface ToolOutcome {
  result: Anthropic.ToolResultBlockParam
  /** The clue that was revealed, if any. */
  clueId?: string
}

/** Claude only asks for a tool. The code decides what happens, based on the case file. */
export function runTool(call: Anthropic.ToolUseBlock, caseData: Case, suspect: Suspect): ToolOutcome {
  const input = (typeof call.input === 'object' && call.input !== null ? call.input : {}) as Record<string, unknown>
  const answer = (content: string, is_error = false): Anthropic.ToolResultBlockParam => ({
    type: 'tool_result',
    tool_use_id: call.id,
    content,
    is_error,
  })

  if (call.name === 'register_clue') {
    const clue = cluesKnownBy(caseData, suspect).find((c) => c.id === input.clue_id)
    if (!clue) return { result: answer('You do not know of any such evidence.', true) }
    return { result: answer('Written down.'), clueId: clue.id }
  }
  if (call.name === 'get_alibi') {
    const other = caseData.suspects.find((s) => s.id === input.suspect_id)
    return { result: other ? answer(`${other.name}: ${other.alibi}`) : answer('There is no such person.', true) }
  }
  return { result: answer('There is no such tool.', true) }
}
