import { createHash } from 'node:crypto'
import { QUESTIONS_PER_SUSPECT } from '../src/game/chatLimits.js'
import type { Store } from './store.js'

const DAY = 24 * 60 * 60

/** Per suspect in a game. A few more than the game allows, because failed questions can be asked again. */
export const MAX_PER_SUSPECT = QUESTIONS_PER_SUSPECT + 5
export const MAX_PER_USER = 150
export const MAX_TOTAL = 3000

/** Vercel sets this header itself, so a visitor cannot fake it there. Hashed, so no IP address is stored. */
function userKey(request: Request, day: string): string {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
  return createHash('sha256').update(`${day}:${ip}`).digest('hex').slice(0, 32)
}

/** Counts one question, and returns false if the game, the user or the whole site has had enough. */
export async function allowQuestion(store: Store, request: Request, gameId: string, suspectId: string): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10)
  const limits: [string, number][] = [
    [`limit:game:${gameId}:${suspectId}`, MAX_PER_SUSPECT],
    [`limit:user:${day}:${userKey(request, day)}`, MAX_PER_USER],
    [`limit:total:${day}`, MAX_TOTAL],
  ]
  // In this order, so a blocked user does not use up the total for everyone else.
  for (const [key, max] of limits) {
    if ((await store.increment(key, DAY)) > max) return false
  }
  return true
}
