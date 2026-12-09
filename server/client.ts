import Anthropic from '@anthropic-ai/sdk'

export const MODEL = 'claude-haiku-5-5'

let client: Anthropic | undefined

/** Created on first use. Reads ANTHROPIC_API_KEY from the environment. */
export function getClient(): Anthropic {
  client ??= new Anthropic({ timeout: 20_000, maxRetries: 1 })
  return client
}
