import type { Case } from '../types'
import { validateCase } from './validateCase'

// Vite finds every JSON file here at build time, so a new case needs no code change.
const files = import.meta.glob('../data/cases/*.json', { eager: true, import: 'default' })

export const cases: Case[] = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, data]) => validateCase(data))

export function getCase(id: string | undefined): Case | undefined {
  return cases.find((c) => c.id === id)
}
