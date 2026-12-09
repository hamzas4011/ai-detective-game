import type Anthropic from '@anthropic-ai/sdk'
import { MAX_HISTORY, MAX_QUESTION_LENGTH } from '../src/game/chatLimits.js'
import type { Case, ChatMessage } from '../src/types.js'

const SUMMARY_LENGTH = 100

function shorten(text: string): string {
  return text.length <= SUMMARY_LENGTH ? text : `${text.slice(0, SUMMARY_LENGTH)}…`
}

/**
 * The latest messages are sent in full. Older ones become a short summary, made by
 * plain code: asking Claude for a summary would cost more than it saves.
 */
export function buildHistory(caseData: Case, messages: ChatMessage[]): Anthropic.MessageParam[] {
  const textOf = (message: ChatMessage) => {
    if (!message.clueId) return message.text
    const clue = caseData.clues.find((c) => c.id === message.clueId)
    if (!clue) return message.text.slice(0, MAX_QUESTION_LENGTH)
    return `(The detective shows you evidence.) ${clue.text} How do you explain it?`
  }

  // The conversation has to start with the player.
  let start = Math.max(0, messages.length - MAX_HISTORY)
  while (messages[start]?.role === 'suspect') start++

  const older = messages.slice(0, start)
  const recent = messages.slice(start).map((m): Anthropic.MessageParam => ({
    role: m.role === 'player' ? 'user' : 'assistant',
    content: textOf(m),
  }))
  if (older.length > 0 && recent.length > 0) {
    const lines = older.map((m) => `${m.role === 'player' ? 'Detective' : 'You'}: ${shorten(textOf(m))}`)
    recent[0].content = `<earlier_conversation>\n${lines.join('\n')}\n</earlier_conversation>\n\n${recent[0].content}`
  }
  return recent
}
