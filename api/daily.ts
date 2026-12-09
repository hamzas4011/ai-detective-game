import { getClient } from '../server/client.js'
import { getTodaysCase, loadDailyCase, today } from '../server/dailyCase.js'
import { hasSharedStore, store } from '../server/store.js'

/** Vercel function: GET /api/daily for today's case, or /api/daily?date=2026-01-31 for an older one. */
export async function GET(request: Request): Promise<Response> {
  // Without shared storage every server instance would pay for a case of its own.
  if (process.env.VERCEL && !hasSharedStore) return unavailable()

  try {
    const date = new URL(request.url, 'http://localhost').searchParams.get('date')
    const isOld = date !== null && date !== today()
    const caseData = isOld ? await loadDailyCase(store, date) : await getTodaysCase(getClient(), store)
    if (!caseData) return unavailable()
    return Response.json(caseData, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' } })
  } catch (error) {
    console.error('Daily case failed:', error)
    return unavailable()
  }
}

function unavailable() {
  return Response.json({ error: 'No case available' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
}
