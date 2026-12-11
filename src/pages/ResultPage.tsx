import { Navigate } from 'react-router'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { PageHeading } from '../components/PageHeading'
import { ShareButton } from '../components/ShareButton'
import { checkAccusation, pointsToCulprit, rankGame } from '../game/logic'
import { useGame } from '../game/useGame'

/** The verdict and the buttons come first, so nobody has to scroll to play again. */
export function ResultPage() {
  const { caseData, state, dispatch } = useGame()
  const { accusation } = state
  // Also handles "Play again": restarting leaves the end phase, which sends the player to the case.
  if (state.phase !== 'end' || !accusation) return <Navigate to={`/case/${caseData.id}`} replace />

  const correct = checkAccusation(caseData, accusation.suspectId)
  const rank = rankGame(caseData, correct, state.clues)
  const culprit = caseData.suspects.find((s) => s.id === caseData.culpritId)
  const accused = caseData.suspects.find((s) => s.id === accusation.suspectId)
  const questions = `${state.questionsUsed} question${state.questionsUsed === 1 ? '' : 's'}`
  // Only these count for the stars: red herrings are not needed, so "of 4" would look like a miss.
  const evidence = caseData.clues.filter((c) => pointsToCulprit(caseData, c))
  const evidenceFound = evidence.filter((c) => state.clues.includes(c.id)).length

  return (
    <main className="mx-auto max-w-3xl p-6">
      <div className="text-center">
        <PageHeading className="text-4xl">{correct ? 'Case solved!' : 'Wrong suspect'}</PageHeading>
        <p className="mt-3 text-lg">
          {correct
            ? `${culprit?.name} was the murderer.`
            : `${accused?.name} is innocent. The murderer was ${culprit?.name}.`}
        </p>
        <p className="mt-6 text-2xl font-bold text-amber-300">
          <span aria-hidden="true" className="mr-3 tracking-widest">
            {'★'.repeat(rank.stars)}
            <span className="text-stone-500">{'★'.repeat(3 - rank.stars)}</span>
          </span>
          <span className="sr-only">{rank.stars} of 3 stars: </span>
          {rank.title}
        </p>
        <p className="mt-2 text-stone-300">
          {questions} · {evidenceFound} of {evidence.length} clues against {culprit?.name}
        </p>
        {correct && rank.stars < 3 && (
          <p className="mt-2 text-sm text-stone-400">Find every clue against {culprit?.name} for 3 stars.</p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <Button onClick={() => dispatch({ type: 'restart' })}>Play again</Button>
          {correct && <ShareButton questionsUsed={state.questionsUsed} />}
        </div>
      </div>

      <h2 className="mt-10 mb-3 text-2xl font-bold">What really happened</h2>
      <Card><p>{caseData.solution}</p></Card>

      <h2 className="mt-8 mb-3 text-2xl font-bold">The clues</h2>
      <ul className="space-y-2">
        {caseData.clues.map((clue) => {
          const found = state.clues.includes(clue.id)
          return (
            <li key={clue.id} className="flex gap-3">
              <span aria-hidden="true" className={`font-bold ${found ? 'text-green-400' : 'text-stone-400'}`}>
                {found ? '✓' : '✗'}
              </span>
              <p>
                {clue.text}{' '}
                <span className="text-stone-400">
                  {found ? 'Found' : 'Missed'}, {pointsToCulprit(caseData, clue) ? 'points to the murderer.' : 'a red herring.'}
                </span>
              </p>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
