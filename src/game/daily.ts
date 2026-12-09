const DAILY_ID = /^daily-(\d{4}-\d{2}-\d{2})$/

export const dailyId = (date: string) => `daily-${date}`

/** "daily-2026-01-31" -> "2026-01-31". Null for the id of an ordinary case. */
export function dailyDate(caseId: string | undefined): string | null {
  return caseId?.match(DAILY_ID)?.[1] ?? null
}
