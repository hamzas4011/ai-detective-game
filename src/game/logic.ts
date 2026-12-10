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

const SOLVED_POINTS = 300
const SPEED_POINTS = 300
const CLUE_POINTS = 400
export const MAX_SCORE = SOLVED_POINTS + SPEED_POINTS + CLUE_POINTS

export function maxQuestions(caseData: Case): number {
  return caseData.suspects.length * QUESTIONS_PER_SUSPECT
}

/** Clues count most, so that guessing without any questions is not the best strategy. */
export function calculateScore(caseData: Case, correct: boolean, questionsUsed: number, cluesFound: number): number {
  const cluePoints = Math.round((CLUE_POINTS * cluesFound) / caseData.clues.length)
  if (!correct) return cluePoints
  const max = maxQuestions(caseData)
  const speedPoints = Math.round((SPEED_POINTS * Math.max(0, max - questionsUsed)) / max)
  return SOLVED_POINTS + speedPoints + cluePoints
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
