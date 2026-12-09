import { Link, Navigate } from 'react-router'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { PageHeading } from '../components/PageHeading'
import { checkAccusation } from '../game/logic'
import { useGame } from '../game/useGame'

export function ResultPage() {
  const { caseData, state, dispatch } = useGame()
  const { accusation } = state
  // Also handles "Play again": restarting leaves the end phase, which sends the player to the case.
  if (state.phase !== 'end' || !accusation) return <Navigate to={`/case/${caseData.id}`} replace />

  const correct = checkAccusation(caseData, accusation.suspectId)
  const accused = caseData.suspects.find((s) => s.id === accusation.suspectId)

  return (
    <main className="mx-auto max-w-3xl p-6">
      <PageHeading>{correct ? 'Case solved!' : 'Wrong suspect'}</PageHeading>
      <p className="mt-4">
        {correct
          ? `You were right: ${accused?.name} is the murderer.`
          : `${accused?.name} is innocent. The real murderer got away.`}
      </p>
      <p className="mt-2 font-semibold text-amber-300">Questions used: {state.questionsUsed}</p>

      <h2 className="mt-8 mb-3 text-2xl font-bold">What really happened</h2>
      <Card><p>{caseData.solution}</p></Card>

      <h2 className="mt-8 mb-3 text-2xl font-bold">Your reasoning</h2>
      <Card><p className="wrap-anywhere whitespace-pre-line">{accusation.reasoning}</p></Card>

      <div className="mt-8 flex flex-wrap items-center gap-6">
        <Button onClick={() => dispatch({ type: 'restart' })}>Play again</Button>
        <Link to="/" className="text-amber-300 underline">Back to all cases</Link>
      </div>
    </main>
  )
}
