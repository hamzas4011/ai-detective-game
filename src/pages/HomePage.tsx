import { CaseCard } from '../components/CaseCard'
import { DailyCaseCard } from '../components/DailyCaseCard'
import { PageHeading } from '../components/PageHeading'
import { cases } from '../game/loadCases'

export function HomePage() {
  return (
    <main className="mx-auto max-w-5xl p-6 py-12">
      <PageHeading className="text-4xl sm:text-5xl">AI Detective Game</PageHeading>
      <p className="mt-4 max-w-xl text-lg text-stone-300">
        Question the suspects, find the lie, name the murderer. You have 30 questions.
      </p>
      <DailyCaseCard />
      <h2 className="mt-10 text-2xl font-bold">Choose a case</h2>
      <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cases.map((c) => <li key={c.id}><CaseCard caseData={c} /></li>)}
      </ul>
    </main>
  )
}
