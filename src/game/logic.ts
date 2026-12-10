import type { Case, Clue } from '../types'
import { QUESTIONS_PER_SUSPECT } from './chatLimits'
import type { Accusation } from './reducer'

export const MAX_REASONING = 500

/** The code owns the truth: the AI never decides who is guilty. */
export function checkAccusation(caseData: Case, suspectId: string): boolean {
  return caseData.culpritId === suspectId
}

/** A clue belongs to the suspect it is about, so the murderer's clues are the ones that matter. */
export function pointsToCulprit(caseData: Case, clue: Clue): boolean {
  return clue.suspectId === caseData.culpritId
}

export function maxQuestions(caseData: Case): number {
  return caseData.suspects.length * QUESTIONS_PER_SUSPECT
}

export interface Rank {
  /** 0 to 3. */
  stars: number
  title: string
}

/**
 * Stars instead of points, so the result is clear at a glance. Based on clues,
 * so a lucky guess without any questions is not the best result.
 */
export function rankGame(caseData: Case, correct: boolean, foundClueIds: string[]): Rank {
  if (!correct) return { stars: 0, title: 'The murderer got away' }
  const found = (c: Clue) => foundClueIds.includes(c.id)
  if (caseData.clues.filter((c) => pointsToCulprit(caseData, c)).every(found)) return { stars: 3, title: 'Master detective' }
  if (caseData.clues.some(found)) return { stars: 2, title: 'Good detective' }
  return { stars: 1, title: 'Lucky guess' }
}

export type AccusationErrors = Partial<Record<keyof Accusation, string>>

export function validateAccusation(caseData: Case, { suspectId, reasoning }: Accusation): AccusationErrors {
  const errors: AccusationErrors = {}
  if (!caseData.suspects.some((s) => s.id === suspectId)) {
    errors.suspectId = 'Choose who you want to accuse.'
  }
  // The reasoning is optional, so that a quick player can accuse with one click.
  if (reasoning.trim().length > MAX_REASONING) {
    errors.reasoning = `Keep your reasoning under ${MAX_REASONING} characters.`
  }
  return errors
}
