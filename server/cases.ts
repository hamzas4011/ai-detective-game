import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { dailyDate } from '../src/game/daily.js'
import { validateCase } from '../src/game/validateCase.js'
import type { Case } from '../src/types.js'
import { loadDailyCase } from './dailyCase.js'
import { store } from './store.js'

// import.meta.glob only exists in Vite, so the server reads the same files from disk.
// vercel.json makes sure they are deployed together with the function.
const folder = path.join(process.cwd(), 'src/data/cases')

export const cases: Case[] = readdirSync(folder)
  .filter((file) => file.endsWith('.json'))
  .map((file) => validateCase(JSON.parse(readFileSync(path.join(folder, file), 'utf8'))))

export async function findCase(id: string): Promise<Case | undefined> {
  const date = dailyDate(id)
  if (date) return loadDailyCase(store, date)
  return cases.find((c) => c.id === id)
}
