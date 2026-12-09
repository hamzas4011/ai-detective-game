import { useEffect, useState } from 'react'
import type { Case } from '../types'
import { validateCase } from './validateCase'

// Writing a new case can take a while for the first visitor of the day.
const TIMEOUT_MS = 120_000

export type DailyCase = { status: 'loading' } | { status: 'error' } | { status: 'ready'; caseData: Case }

/** Today's case, or the one from the given date. */
export function useDailyCase(date?: string): DailyCase {
  const [result, setResult] = useState<DailyCase>({ status: 'loading' })

  useEffect(() => {
    let current = true
    async function load() {
      const response = await fetch(date ? `/api/daily?date=${date}` : '/api/daily', {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (!response.ok) throw new Error(`Daily case failed with status ${response.status}`)
      return validateCase(await response.json())
    }
    load().then(
      (caseData) => current && setResult({ status: 'ready', caseData }),
      () => current && setResult({ status: 'error' }),
    )
    return () => {
      current = false
    }
  }, [date])

  return result
}
