import type { Case } from '../types.js'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requireStrings(value: unknown, keys: string[], where: string): asserts value is Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`${where} must be an object`)
  for (const key of keys) {
    const field = value[key]
    if (typeof field !== 'string' || field.trim() === '') {
      throw new Error(`${where}: "${key}" must be a non-empty string`)
    }
  }
}

function requireUniqueIds(items: { id: string }[], where: string) {
  if (new Set(items.map((i) => i.id)).size !== items.length) {
    throw new Error(`${where}: ids must be unique`)
  }
}

/** Turns unknown JSON into a Case, or throws. Used by the browser and the server. */
export function validateCase(data: unknown): Case {
  requireStrings(data, ['id', 'title', 'description', 'time', 'place', 'culpritId', 'solution'], 'Case')
  const { suspects, clues } = data
  if (!Array.isArray(suspects) || suspects.length < 2) throw new Error('Case needs at least two suspects')
  if (!Array.isArray(clues) || clues.length === 0) throw new Error('Case needs at least one clue')
  for (const s of suspects) {
    requireStrings(s, ['id', 'name', 'personality', 'alibi', 'secret', 'lie'], 'Suspect')
  }
  for (const c of clues) requireStrings(c, ['id', 'text', 'suspectId'], 'Clue')

  for (const { suggestions } of suspects) {
    if (suggestions === undefined) continue
    if (!Array.isArray(suggestions)) throw new Error('Suggestions must be a list')
    for (const s of suggestions) {
      requireStrings(s, ['question', 'backupReply'], 'Suggestion')
      if (s.clueId !== undefined && !clues.some((c) => c.id === s.clueId)) {
        throw new Error('A suggestion points to an unknown clue')
      }
    }
  }

  const result = data as unknown as Case
  requireUniqueIds(result.suspects, 'Suspects')
  requireUniqueIds(result.clues, 'Clues')
  const ids = new Set(result.suspects.map((s) => s.id))
  if (!ids.has(result.culpritId)) throw new Error('culpritId must match a suspect')
  for (const clue of result.clues) {
    if (!ids.has(clue.suspectId)) throw new Error(`Clue "${clue.id}" points to an unknown suspect`)
    const { knownBy } = clue
    if (knownBy !== undefined && !(Array.isArray(knownBy) && knownBy.every((id) => ids.has(id)))) {
      throw new Error(`Clue "${clue.id}" is known by an unknown suspect`)
    }
  }
  if (!result.clues.some((c) => c.suspectId === result.culpritId)) {
    throw new Error('At least one clue must point to the culprit')
  }
  return result
}
