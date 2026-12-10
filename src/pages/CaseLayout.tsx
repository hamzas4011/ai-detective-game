import { useEffect, useReducer } from 'react'
import { Outlet, useParams } from 'react-router'
import { getCase } from '../game/loadCases'
import { canAsk, gameReducer } from '../game/reducer'
import { loadGame, saveGame } from '../game/storage'
import { getSuspectReply, LimitError } from '../game/suspectReply'
import type { Game } from '../game/useGame'
import type { Case, ChatMessage } from '../types'
import { NotFoundPage } from './NotFoundPage'

/** Parent route of all pages in a case. It owns the game state, so it survives moving between them. */
export function CaseLayout() {
  const { id } = useParams()
  const caseData = getCase(id)
  if (!caseData) return <NotFoundPage />
  // The key gives every case its own state.
  return <GameProvider key={caseData.id} caseData={caseData} />
}

function GameProvider({ caseData }: { caseData: Case }) {
  const [state, dispatch] = useReducer(gameReducer, caseData, loadGame)

  useEffect(() => saveGame(caseData.id, state), [caseData.id, state])

  async function ask(text: string, suspectId: string, clueId?: string) {
    const question = text.trim()
    const { gameId } = state
    if (gameId === null || question === '' || !canAsk({ ...state, selectedSuspectId: suspectId })) return

    const requestId = crypto.randomUUID()
    const messages: ChatMessage[] = [...(state.chats[suspectId] ?? []), { role: 'player', text: question, clueId }]
    dispatch({ type: 'selectSuspect', suspectId })
    dispatch({ type: 'ask', requestId, text: question, clueId })
    try {
      const reply = await getSuspectReply(
        { caseId: caseData.id, suspectId, gameId, messages },
        {
          onText: (chunk) => dispatch({ type: 'replyChunk', requestId, text: chunk }),
          onClue: (found) => dispatch({ type: 'findClue', requestId, clueId: found }),
        },
      )
      dispatch({ type: 'reply', requestId, text: reply })
    } catch (error) {
      console.error(error)
      const backup = caseData.suspects
        .find((s) => s.id === suspectId)
        ?.suggestions?.find((s) => s.question === question)
      if (backup) {
        if (backup.clueId) dispatch({ type: 'findClue', requestId, clueId: backup.clueId })
        dispatch({ type: 'reply', requestId, text: backup.backupReply, backup: true })
        return
      }
      dispatch({ type: 'askFailed', requestId, reason: error instanceof LimitError ? 'limit' : 'error' })
    }
  }

  const game: Game = { caseData, state, dispatch, ask }
  return <Outlet context={game} />
}
