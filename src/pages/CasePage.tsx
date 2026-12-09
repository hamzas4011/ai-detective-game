import { useEffect } from 'react'
import { Link, Navigate } from 'react-router'
import { Button } from '../components/Button'
import { ChatInput } from '../components/ChatInput'
import { MessageList } from '../components/MessageList'
import { QuestionCounter } from '../components/QuestionCounter'
import { SuspectCard } from '../components/SuspectCard'
import { buttonStyles } from '../components/buttonStyles'
import { PageHeading } from '../components/PageHeading'
import { canAsk, MAX_QUESTIONS } from '../game/reducer'
import { useGame } from '../game/useGame'

export function CasePage() {
  const { caseData, state, dispatch, ask } = useGame()
  const started = state.phase !== 'start'
  const suspect = caseData.suspects.find((s) => s.id === state.selectedSuspectId)
  const failed = state.failed?.suspectId === suspect?.id ? state.failed : null
  const outOfQuestions = state.questionsUsed >= MAX_QUESTIONS

  // Coming back from the accusation page continues the interrogation.
  useEffect(() => dispatch({ type: 'resumeInterrogation' }), [dispatch])

  if (state.phase === 'end') return <Navigate to={`/case/${caseData.id}/result`} replace />

  return (
    <main className="mx-auto max-w-5xl p-6">
      <PageHeading>{caseData.title}</PageHeading>
      <p className="mt-2 text-stone-400">{caseData.place} – {caseData.time}</p>
      <p className="mt-4 max-w-2xl">{caseData.description}</p>

      {!started && (
        <Button className="mt-6" onClick={() => dispatch({ type: 'start' })}>Start the interrogation</Button>
      )}
      {started && (
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <QuestionCounter used={state.questionsUsed} />
          <Link to={`/case/${caseData.id}/accuse`} className={buttonStyles}>Make an accusation</Link>
        </div>
      )}

      <h2 className="mt-8 text-2xl font-bold">Suspects</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {caseData.suspects.map((s) => (
          <li key={s.id}>
            <SuspectCard
              suspect={s}
              selected={s.id === suspect?.id}
              onSelect={started ? () => dispatch({ type: 'selectSuspect', suspectId: s.id }) : undefined}
            />
          </li>
        ))}
      </ul>

      {started && (
        <section aria-labelledby="chat-heading" className="mt-8">
          <h2 id="chat-heading" className="mb-4 text-2xl font-bold">
            {suspect ? `Questioning ${suspect.name}` : 'Interrogation'}
          </h2>
          {suspect ? (
            <div key={suspect.id}>
              <MessageList
                messages={state.chats[suspect.id] ?? []}
                suspectName={suspect.name}
                waiting={state.pending?.suspectId === suspect.id}
              />
              <div role="alert">
                {failed && (
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <p className="wrap-anywhere">
                      Your question “{failed.text}” could not be answered. It was not counted.
                    </p>
                    <Button aria-disabled={!canAsk(state)} onClick={() => ask(failed.text)}>Try again</Button>
                  </div>
                )}
              </div>
              {!outOfQuestions && (
                <ChatInput suspectName={suspect.name} canSend={canAsk(state)} onSend={ask} />
              )}
            </div>
          ) : (
            <p>Choose a suspect to question.</p>
          )}
          <p role="status" className="mt-4 font-semibold">
            {outOfQuestions && 'You have no questions left. It is time to make an accusation.'}
          </p>
        </section>
      )}
    </main>
  )
}
