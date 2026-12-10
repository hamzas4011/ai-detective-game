import { Link } from 'react-router'
import { buttonStyles } from '../components/buttonStyles'
import { PageHeading } from '../components/PageHeading'
import { cases } from '../game/loadCases'
import { loadGame } from '../game/storage'

const caseData = cases[0]

export function HomePage() {
  const { phase } = loadGame(caseData)
  const action = phase === 'start' ? 'Play' : phase === 'end' ? 'See your result' : 'Continue'
  return (
    <main className="mx-auto max-w-3xl p-6 py-16">
      <PageHeading className="text-4xl sm:text-5xl">AI Detective Game</PageHeading>
      <p className="mt-4 max-w-xl text-lg text-stone-300">
        A murder at a snowed-in mountain hotel. Question the suspects, played by AI, find the lie, and name the
        murderer.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <Link to={`/case/${caseData.id}`} className={`${buttonStyles} text-lg`}>{action}</Link>
        <p className="text-stone-300">Takes about two minutes. No login needed.</p>
      </div>
    </main>
  )
}
