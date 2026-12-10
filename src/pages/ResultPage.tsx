import { Navigate } from 'react-router'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { PageHeading } from '../components/PageHeading'
import { ShareButton } from '../components/ShareButton'
import { calculateScore, checkAccusation, MAX_SCORE, pointsToCulprit } from '../game/logic'
import { useGame } from '../game/useGame'

export function ResultPage() {
  const { caseData, state, dispatch } = useGame()
  const { accusation } = state
  // Also handles "Play again": restarting leaves the end phase, which sends the player to the case.
  if (state.phase !== 'end' || !accusation) return <Navigate to={`/case/${caseData.id}`} replace />

  const correct = checkAccusation(caseData, accusation.suspectId)
  const score = calculateScore(caseData, correct, state.questionsUsed, state.clues.length)
  const accused = caseData.suspects.find((s) => s.id === accusation.suspectId)

  return (
    <main className="mx-auto max-w-3xl p-6">
      <PageHeading>{correct ? 'Case solved!' : 'Wrong suspect'}</PageHeading>
      <p className="mt-4">
        {correct
          ? `You were right: ${accused?.name} is the murderer.`
          : `${accused?.name} is innocent. The real murderer got away.`}
      </p>
      <p className="mt-4 text-2xl font-bold text-amber-300">Score: {score} of {MAX_SCORE}</p>
      <p className="mt-1">Questions used: {state.questionsUsed}</p>
      <p>Clues found: {state.clues.length} of {caseData.clues.length}</p>

      <h2 className="mt-8 mb-3 text-2xl font-bold">What really happened</h2>
      <Card><p>{caseData.solution}</p></Card>

      <h2 className="mt-8 mb-3 text-2xl font-bold">The clues</h2>
      <ul className="space-y-2">
        {caseData.clues.map((clue) => {
          const found = state.clues.includes(clue.id)
          return (
            <li key={clue.id}>
              <Card>
                <p>{clue.text}</p>
                <p className="mt-1 text-sm text-stone-400">
                  {found ? 'You found it.' : 'You missed it.'}{' '}
                  {pointsToCulprit(caseData, clue) ? 'It points to the murderer.' : 'A red herring.'}
                </p>
              </Card>
            </li>
          )
        })}
      </ul>

      {accusation.reasoning && (
        <>
          <h2 className="mt-8 mb-3 text-2xl font-bold">Your reasoning</h2>
          <Card><p className="wrap-anywhere whitespace-pre-line">{accusation.reasoning}</p></Card>
        </>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-6">
        <Button onClick={() => dispatch({ type: 'restart' })}>Play again</Button>
        {correct && <ShareButton questionsUsed={state.questionsUsed} />}
      </div>
    </main>
  )
}
