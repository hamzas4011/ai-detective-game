/** A small key-value store. Values expire after the given number of seconds. */
export interface Store {
  /** Adds one to a counter and returns the new count. */
  increment(key: string, seconds: number): Promise<number>
}

/** For local development and tests. On Vercel every instance would get its own. */
export function createMemoryStore(now: () => number = Date.now): Store {
  const items = new Map<string, { value: string; expires: number }>()
  const read = (key: string) => {
    const item = items.get(key)
    if (item && item.expires > now()) return item.value
    items.delete(key)
    return null
  }
  const write = (key: string, value: string, seconds: number) => {
    items.set(key, { value, expires: now() + seconds * 1000 })
  }
  return {
    async increment(key, seconds) {
      const count = Number(read(key) ?? 0) + 1
      write(key, String(count), seconds)
      return count
    },
  }
}

/** Upstash Redis over its REST API, so no extra package is needed. */
export function createRedisStore(url: string, token: string): Store {
  async function run(...commands: (string | number)[][]): Promise<unknown[]> {
    const response = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) throw new Error(`Redis answered with status ${response.status}`)
    const replies = (await response.json()) as { result?: unknown; error?: string }[]
    return replies.map(({ result, error }) => {
      if (error) throw new Error(`Redis: ${error}`)
      return result
    })
  }
  return {
    async increment(key, seconds) {
      const [count] = await run(['INCR', key], ['EXPIRE', key, seconds])
      return Number(count)
    },
  }
}

// Vercel's Upstash integration uses the KV_ names, Upstash itself the others.
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN

export const store: Store = url && token ? createRedisStore(url, token) : createMemoryStore()
