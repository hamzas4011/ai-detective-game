import { useParams } from 'react-router'
import { SuspectCard } from '../components/SuspectCard'
import { getCase } from '../game/loadCases'
import { NotFoundPage } from './NotFoundPage'

export function CasePage() {
  const { id } = useParams()
  const currentCase = getCase(id)
  if (!currentCase) return <NotFoundPage />

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-3xl font-bold">{currentCase.title}</h1>
      <p className="mt-2 text-stone-400">{currentCase.place} – {currentCase.time}</p>
      <p className="mt-4">{currentCase.description}</p>
      <h2 className="mt-6 text-2xl font-bold">Suspects</h2>
      <ul className="mt-4">
        {currentCase.suspects.map((suspect) => (
          <li key={suspect.id}><SuspectCard suspect={suspect} /></li>
        ))}
      </ul>
    </main>
  )
}
