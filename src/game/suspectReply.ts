import type { ChatMessage } from '../types'

const FAKE_REPLIES = [
  'I have already told you everything I know.',
  'Why are you asking me? Talk to the others.',
  'It has been a long night. I would rather not talk about it.',
]

/** Placeholder until the chat is connected to Claude (build step 7). */
export async function getSuspectReply(history: ChatMessage[]): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 600))
  const earlierReplies = history.filter((m) => m.role === 'suspect').length
  return FAKE_REPLIES[earlierReplies % FAKE_REPLIES.length]
}
