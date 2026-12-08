import type { Case } from '../types'
import type { Accusation } from './reducer'

export const MIN_REASONING = 10
export const MAX_REASONING = 500

/** The code owns the truth: the AI never decides who is guilty. */
export function checkAccusation(caseData: Case, suspectId: string): boolean {
  return caseData.culpritId === suspectId
}

export type AccusationErrors = Partial<Record<keyof Accusation, string>>

export function validateAccusation(caseData: Case, { suspectId, reasoning }: Accusation): AccusationErrors {
  const errors: AccusationErrors = {}
  if (!caseData.suspects.some((s) => s.id === suspectId)) {
    errors.suspectId = 'Choose who you want to accuse.'
  }
  const length = reasoning.trim().length
  if (length < MIN_REASONING) {
    errors.reasoning = `Explain your reasoning in at least ${MIN_REASONING} characters.`
  } else if (length > MAX_REASONING) {
    errors.reasoning = `Keep your reasoning under ${MAX_REASONING} characters.`
  }
  return errors
}
