import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { Button } from '../components/Button'
import { ClueItem } from '../components/ClueItem'
import { PageHeading } from '../components/PageHeading'
import { MAX_REASONING, validateAccusation, type AccusationErrors } from '../game/logic'
import { useGame } from '../game/useGame'

export function AccusePage() {
  const { caseData, state, dispatch } = useGame()
  const [suspectId, setSuspectId] = useState('')
  const [reasoning, setReasoning] = useState('')
  const [errors, setErrors] = useState<AccusationErrors>({})
  const firstRadioRef = useRef<HTMLInputElement>(null)
  const reasoningRef = useRef<HTMLTextAreaElement>(null)

  // The URL decides where the player is; this keeps the game phase in step with it.
  useEffect(() => dispatch({ type: 'openAccusation' }), [dispatch])

  const found = caseData.clues.filter((c) => state.clues.includes(c.id))

  if (state.phase === 'start') return <Navigate to={`/case/${caseData.id}`} replace />
  if (state.phase === 'end') return <Navigate to={`/case/${caseData.id}/result`} replace />

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const accusation = { suspectId, reasoning: reasoning.trim() }
    const found = validateAccusation(caseData, accusation)
    setErrors(found)
    if (found.suspectId) firstRadioRef.current?.focus()
    else if (found.reasoning) reasoningRef.current?.focus()
    else dispatch({ type: 'accuse', accusation })
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      <PageHeading>Make your accusation</PageHeading>
      <p className="mt-2 text-stone-300">{caseData.title}. You only get one try.</p>

      {/* The clues in front of the player at the moment they matter most. */}
      <h2 className="mt-6 text-xl font-bold">Your clues</h2>
      {found.length === 0 ? (
        <p className="mt-2 text-stone-400">
          You have not found any clues yet.{' '}
          <Link to={`/case/${caseData.id}`} className="text-amber-300 underline">Question the suspects</Link> first?
        </p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {found.map((clue) => {
            const index = caseData.suspects.findIndex((s) => s.id === clue.suspectId)
            return (
              <li key={clue.id}>
                <ClueItem clue={clue} suspect={caseData.suspects[index]} suspectIndex={index} />
              </li>
            )
          })}
        </ul>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
        <fieldset aria-describedby={errors.suspectId ? 'suspect-error' : undefined}>
          <legend className="font-semibold">Who is the murderer?</legend>
          <div className="mt-2 space-y-2">
            {caseData.suspects.map((s, index) => (
              <label
                key={s.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-stone-700 bg-stone-900 p-4 has-checked:border-amber-400"
              >
                <input
                  ref={index === 0 ? firstRadioRef : undefined}
                  type="radio"
                  name="suspect"
                  required
                  value={s.id}
                  checked={suspectId === s.id}
                  onChange={() => setSuspectId(s.id)}
                  className="size-5 accent-amber-400"
                />
                {s.name}
              </label>
            ))}
          </div>
          {errors.suspectId && <p id="suspect-error" role="alert" className="mt-2 text-red-300">{errors.suspectId}</p>}
        </fieldset>

        <div>
          <label htmlFor="reasoning" className="font-semibold">
            Why do you think so? <span className="font-normal text-stone-400">(optional)</span>
          </label>
          <textarea
            ref={reasoningRef}
            id="reasoning"
            rows={4}
            maxLength={MAX_REASONING}
            value={reasoning}
            onChange={(event) => setReasoning(event.target.value)}
            aria-invalid={Boolean(errors.reasoning)}
            aria-describedby={errors.reasoning ? 'reasoning-error' : undefined}
            className="mt-2 block w-full rounded-md border border-stone-500 bg-stone-900 px-4 py-2.5"
          />
          {errors.reasoning && <p id="reasoning-error" role="alert" className="mt-2 text-red-300">{errors.reasoning}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <Button type="submit">Accuse</Button>
          <Link to={`/case/${caseData.id}`} className="text-amber-300 underline">Back to the interrogation</Link>
        </div>
      </form>
    </main>
  )
}
