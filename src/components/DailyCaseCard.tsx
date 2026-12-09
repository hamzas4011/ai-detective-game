import { useDailyCase } from '../game/useDailyCase'
import { Card } from './Card'
import { CaseCard } from './CaseCard'

/** The rest of the game works without the daily case, so an error just hides it. */
export function DailyCaseCard() {
  const daily = useDailyCase()
  if (daily.status === 'error') return null
  return (
    <section aria-labelledby="daily-heading" className="mt-10">
      <h2 id="daily-heading" className="mb-4 text-2xl font-bold">Today's case</h2>
      {daily.status === 'ready' ? (
        <CaseCard caseData={daily.caseData} label="New every day, the same for everyone" />
      ) : (
        <Card><p role="status">Opening today's case file…</p></Card>
      )}
    </section>
  )
}
