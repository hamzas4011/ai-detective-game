import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { Button } from '../components/Button'
import { ChatInput } from '../components/ChatInput'
import { MessageList } from '../components/MessageList'
import { Modal } from '../components/Modal'
import { Notebook } from '../components/Notebook'
import { QuestionCounter } from '../components/QuestionCounter'
import { SuggestedQuestions } from '../components/SuggestedQuestions'
import { SuspectCard } from '../components/SuspectCard'
import { buttonStyles, secondaryButtonStyles } from '../components/buttonStyles'
import { PageHeading } from '../components/PageHeading'
import { QUESTIONS_PER_SUSPECT } from '../game/chatLimits'
import { maxQuestions } from '../game/logic'
import { canAsk, questionsLeft } from '../game/reducer'
import { useGame } from '../game/useGame'
import type { Clue } from '../types'

const DEFAULT_QUESTIONS = ['Where were you when it happened?', 'What are you hiding?', 'Who do you suspect?']

export function CasePage() {
  const { caseData, state, dispatch, ask } = useGame()
  const [clueToShow, setClueToShow] = useState<Clue | null>(null)
  const [choseSuspect, setChoseSuspect] = useState(false)
  const started = state.phase !== 'start'
  const suspect = caseData.suspects.find((s) => s.id === state.selectedSuspectId)
  const failed = state.failed?.suspectId === suspect?.id ? state.failed : null
  const outOfQuestions = caseData.suspects.every((s) => questionsLeft(state, s.id) === 0)
  const suspectDone = suspect !== undefined && questionsLeft(state, suspect.id) === 0

  const firstSuspectId = caseData.suspects[0].id

  // No start button: opening the case starts the game, so the player can ask at once.
  useEffect(() => {
    if (state.phase !== 'start') return
    dispatch({ type: 'start', gameId: crypto.randomUUID() })
    dispatch({ type: 'selectSuspect', suspectId: firstSuspectId })
  }, [state.phase, dispatch, firstSuspectId])

  // Coming back from the accusation page continues the interrogation.
  useEffect(() => dispatch({ type: 'resumeInterrogation' }), [dispatch])

  // No "Are you sure?": a game is short, so starting over is quick and losing one costs little.
  function startOver() {
    setChoseSuspect(false)
    // Started again in the same update, so the page never blinks and the button keeps focus.
    dispatch({ type: 'restart' })
    dispatch({ type: 'start', gameId: crypto.randomUUID() })
    dispatch({ type: 'selectSuspect', suspectId: firstSuspectId })
  }

  if (state.phase === 'end') return <Navigate to={`/case/${caseData.id}/result`} replace />

  return (
    <main className="mx-auto max-w-5xl p-6">
      <p className="mb-1 text-sm font-semibold tracking-wider text-amber-300 uppercase">AI Detective Game</p>
      <PageHeading>{caseData.title}</PageHeading>
      <p className="mt-2 text-stone-400">{caseData.place} – {caseData.time}</p>
      <p className="mt-4 max-w-2xl">
        {caseData.description}{' '}
        <span className="text-amber-200">The suspects are played by AI, so you can ask them anything.</span>
      </p>

      {state.questionsUsed === 0 && (
        <>
          <h2 className="mt-6 text-lg font-bold">How to play</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-6 text-stone-300">
            <li>Question the suspects. Click a suggested question, or write your own.</li>
            <li>Find the lie. When a suspect lets a clue slip, it goes into your notebook. Not every clue points to the murderer.</li>
            <li>Accuse the murderer. You have {QUESTIONS_PER_SUSPECT} questions for each suspect, but a few are often enough.</li>
          </ol>
        </>
      )}
      {started && (
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <QuestionCounter used={state.questionsUsed} max={maxQuestions(caseData)} />
          <Link to={`/case/${caseData.id}/accuse`} className={buttonStyles}>Make an accusation</Link>
          {/* Always shown, so it keeps focus after a click. */}
          <button type="button" onClick={startOver} className={secondaryButtonStyles}>
            <span aria-hidden="true">↻</span> Start over
          </button>
        </div>
      )}

      <h2 className="mt-8 text-2xl font-bold">Suspects</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {caseData.suspects.map((s, i) => (
          <li key={s.id}>
            <SuspectCard
              suspect={s}
              index={i}
              selected={s.id === suspect?.id}
              questionsLeft={started ? questionsLeft(state, s.id) : undefined}
              onSelect={
                started
                  ? () => {
                      setChoseSuspect(true)
                      dispatch({ type: 'selectSuspect', suspectId: s.id })
                    }
                  : undefined
              }
            />
          </li>
        ))}
      </ul>

      {/* Side by side on a wide screen, so the player sees clues appear while asking. */}
      {started && (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-3">
          <section aria-labelledby="chat-heading" className="lg:col-span-2">
            <h2 id="chat-heading" className="mb-4 text-2xl font-bold">
              {suspect ? `Questioning ${suspect.name}` : 'Interrogation'}
            </h2>
            {suspect ? (
              <div key={suspect.id}>
                <MessageList
                  messages={state.chats[suspect.id] ?? []}
                  suspectName={suspect.name}
                  portraitSeed={suspect.id + suspect.name}
                  portraitIndex={caseData.suspects.indexOf(suspect)}
                  pendingText={state.pending?.suspectId === suspect.id ? state.pending.text : null}
                  clues={caseData.clues}
                />
                <div role="alert">
                  {failed && (
                    <div className="mt-4 flex flex-wrap items-center gap-4">
                      <p className="wrap-anywhere">
                        {failed.reason === 'limit'
                          ? 'You have reached the limit for questions. Come back tomorrow, or make your accusation now.'
                          : `Your question “${failed.text}” could not be answered. It was not counted.`}
                      </p>
                      {failed.reason === 'error' && (
                        <Button
                          aria-disabled={!canAsk(state)}
                          onClick={() => ask(failed.text, failed.suspectId, failed.clueId)}
                        >
                          Try again
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                {!suspectDone && (
                  <SuggestedQuestions
                    questions={suspect.suggestions?.map((s) => s.question) ?? DEFAULT_QUESTIONS}
                    asked={state.chats[suspect.id] ?? []}
                    canSend={canAsk(state)}
                    onSend={(text) => ask(text, suspect.id)}
                  />
                )}
                {!suspectDone && (
                  <ChatInput
                    suspectName={suspect.name}
                    autoFocus={choseSuspect}
                    canSend={canAsk(state)}
                    onSend={(text) => ask(text, suspect.id)}
                  />
                )}
              </div>
            ) : (
              <p>Choose a suspect to question.</p>
            )}
            <p role="status" className="mt-4 font-semibold">
              {outOfQuestions
                ? 'You have no questions left. It is time to make an accusation.'
                : suspectDone && `You have asked ${suspect.name} all your questions. Question another suspect, or make your accusation.`}
            </p>
            {/* Right where the player is looking, not only at the top of the page. */}
            {outOfQuestions && (
              <Link to={`/case/${caseData.id}/accuse`} className={`${buttonStyles} mt-4`}>Make an accusation</Link>
            )}
          </section>
          <Notebook
            clues={caseData.clues.filter((c) => state.clues.includes(c.id))}
            total={caseData.clues.length}
            suspects={caseData.suspects}
            canShow={state.pending === null && !outOfQuestions}
            onShow={setClueToShow}
          />
        </div>
      )}

      {clueToShow && (
        <Modal title="Who do you confront with this clue?" onClose={() => setClueToShow(null)}>
          <p>{clueToShow.text}</p>
          <p className="mt-2 text-sm text-stone-400">This uses one question.</p>
          <ul className="mt-4 space-y-2">
            {caseData.suspects.map((s) => {
              const left = questionsLeft(state, s.id) > 0
              return (
                <li key={s.id}>
                  <Button
                    className="w-full"
                    aria-disabled={!left}
                    onClick={() => {
                      if (!left) return
                      setClueToShow(null)
                      ask(`Look at this: ${clueToShow.text} How do you explain it?`, s.id, clueToShow.id)
                    }}
                  >
                    {s.name}
                    {!left && ' (no questions left)'}
                  </Button>
                </li>
              )
            })}
          </ul>
        </Modal>
      )}
    </main>
  )
}
