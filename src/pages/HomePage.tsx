import { Link } from 'react-router'
import { buttonStyles } from '../components/buttonStyles'
import { CaseCard } from '../components/CaseCard'
import { DailyCaseCard } from '../components/DailyCaseCard'
import { PageHeading } from '../components/PageHeading'
import { cases } from '../game/loadCases'

export function HomePage() {
  return (
    <main className="mx-auto max-w-5xl p-6 py-12">
      <PageHeading className="text-4xl sm:text-5xl">AI Detective Game</PageHeading>
      <p className="mt-4 max-w-xl text-lg text-stone-300">
        Question suspects played by AI, find the lie, and name the murderer.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-6">
        <Link to={`/case/${cases[0].id}`} className={`${buttonStyles} text-lg`}>Play now</Link>
        <p className="text-stone-300">Takes about two minutes. No login needed.</p>
      </div>
      <h2 className="mt-10 text-2xl font-bold">Choose a case</h2>
      <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cases.map((c) => <li key={c.id}><CaseCard caseData={c} /></li>)}
      </ul>
      <DailyCaseCard />
    </main>
  )
}
