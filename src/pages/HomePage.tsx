import { CaseCard } from '../components/CaseCard'
import { cases } from '../game/loadCases'

export function HomePage() {
  return (
    <main className="mx-auto max-w-5xl p-6 py-12">
      <h1 className="text-4xl font-bold sm:text-5xl">AI Detective Game</h1>
      <p className="mt-4 max-w-xl text-lg text-stone-300">
        Question the suspects, find the lie, name the murderer. You have 30 questions.
      </p>
      <h2 className="mt-10 text-2xl font-bold">Choose a case</h2>
      <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cases.map((c) => <li key={c.id}><CaseCard caseData={c} /></li>)}
      </ul>
    </main>
  )
}
