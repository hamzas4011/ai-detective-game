import type Anthropic from '@anthropic-ai/sdk'
import { dailyId } from '../src/game/daily.js'
import { validateCase } from '../src/game/validateCase.js'
import type { Case } from '../src/types.js'
import { MODEL } from './client.js'
import type { Store } from './store.js'

/** Kept for a few days, so that a game in progress can be finished. */
const KEEP_SECONDS = 4 * 24 * 60 * 60
/** If writing fails, wait this long before trying again, to limit the cost. */
const LOCK_SECONDS = 30 * 60
const ATTEMPTS = 2
const MAX_TEXT = 600

const caseKey = (date: string) => `daily:${date}`

export const today = () => new Date().toISOString().slice(0, 10)

export async function loadDailyCase(store: Store, date: string): Promise<Case | undefined> {
  const saved = await store.get(caseKey(date))
  return saved === null ? undefined : validateCase(JSON.parse(saved))
}

/** Today's case. The first visitor of the day makes it, everyone else gets the same one. */
export async function getTodaysCase(client: Anthropic, store: Store): Promise<Case | undefined> {
  const date = today()
  const saved = await loadDailyCase(store, date)
  if (saved) return saved
  // Only one request gets the lock, so the case is never written twice.
  if (!(await store.setIfAbsent(`daily-lock:${date}`, '1', LOCK_SECONDS))) return undefined

  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const caseData = checkGeneratedCase(await writeCase(client), date)
      await store.set(caseKey(date), JSON.stringify(caseData), KEEP_SECONDS)
      return caseData
    } catch (error) {
      console.error(`Daily case, attempt ${attempt}:`, error)
    }
  }
  return undefined
}

/** Stricter than validateCase, because nobody has read this case before it is published. */
export function checkGeneratedCase(data: unknown, date: string): Case {
  const { suspects, clues, ...rest } = validateCase({ ...(data as object), id: dailyId(date) })
  if (suspects.length < 3 || suspects.length > 4) throw new Error('A daily case needs three or four suspects')
  if (new Set(suspects.map((s) => s.name)).size !== suspects.length) throw new Error('Names must be unique')
  for (const { id } of [...suspects, ...clues]) {
    if (!/^[a-z0-9-]{1,40}$/.test(id)) throw new Error(`Bad id: ${id}`)
  }
  for (const s of suspects) {
    const about = clues.filter((c) => c.suspectId === s.id).length
    const needed = s.id === rest.culpritId ? 2 : 1
    if (about < needed) throw new Error(`Too few clues about ${s.id}`)
  }
  const texts = [rest, ...suspects, ...clues].flatMap((o) => Object.values(o)).filter((v) => typeof v === 'string')
  if (texts.some((t) => t.length > MAX_TEXT)) throw new Error('A text is too long')
  return { suspects, clues, ...rest }
}

const string = { type: 'string' }
function object(properties: Record<string, unknown>) {
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false }
}

const CASE_SCHEMA = object({
  title: string,
  description: string,
  time: string,
  place: string,
  suspects: {
    type: 'array',
    items: object({ id: string, name: string, personality: string, alibi: string, secret: string, lie: string }),
  },
  culpritId: string,
  clues: {
    type: 'array',
    items: object({ id: string, text: string, suspectId: string, knownBy: { type: 'array', items: string } }),
  },
  solution: string,
})

const PROMPT = `Write a case for a family-friendly murder-mystery game. The player questions the suspects, collects clues and accuses one of them. The case must be fair: the clues point to exactly one murderer.

- Three suspects, with different names and personalities. Ids are short lowercase words, such as the first name. Use fictional people and places only.
- title, time (like "Saturday, 11:00 PM") and place are short. description is two sentences: who was killed and how, and why only these suspects are possible. It must not hint at who did it.
- Every suspect has an alibi ("Says he was in the garden."), a secret they are ashamed of, and a lie ("Says he was in the garden, but was in the cellar."). These are shown to the actor playing the suspect. Do not write that anyone is the murderer in them: the murderer's secret is the motive, and the lie hides where they were.
- Every innocent suspect has one clue, which explains their secret and shows it has nothing to do with the murder. The murderer has two clues: one that breaks the alibi and one that reveals the motive.
- clue.suspectId is the suspect the clue is about. clue.knownBy lists the ids of other suspects who could have seen it, at most one.
- solution is three sentences: who did it and why, which clues prove it, and what the others were hiding.

Keep each text under 300 characters, in plain English.`

async function writeCase(client: Anthropic): Promise<unknown> {
  const message = await client.messages.create(
    {
      model: MODEL,
      max_tokens: 8000,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: CASE_SCHEMA } },
      messages: [{ role: 'user', content: `${PROMPT}\n\nSetting: ${randomSetting()}.` }],
    },
    { timeout: 50_000, maxRetries: 0 },
  )
  if (message.stop_reason !== 'end_turn') throw new Error(`Claude stopped: ${message.stop_reason}`)
  return JSON.parse(message.content.map((b) => (b.type === 'text' ? b.text : '')).join(''))
}

// Without this, the cases tend to look like each other.
const PLACES = ['a train', 'a museum', 'a vineyard', 'a chess tournament', 'a fishing village', 'a botanical garden',
  'a film set', 'a ski lodge', 'a library', 'a travelling circus', 'a research station', 'a bakery', 'an auction house',
  'a river cruise', 'an observatory', 'an opera house']
const TIMES = ['the 1920s', 'the 1950s', 'the 1980s', 'the present day']

function randomSetting(): string {
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]
  return `${pick(PLACES)}, in ${pick(TIMES)}`
}
