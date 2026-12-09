import { useReducer } from 'react'
import { Outlet, useParams } from 'react-router'
import { getCase } from '../game/loadCases'
import { canAsk, gameReducer, initialState } from '../game/reducer'
import { getSuspectReply } from '../game/suspectReply'
import type { Game } from '../game/useGame'
import type { Case, ChatMessage } from '../types'
import { NotFoundPage } from './NotFoundPage'

/** Parent route of all pages in a case. It owns the game state, so it survives moving between them. */
export function CaseLayout() {
  const { id } = useParams()
  const caseData = getCase(id)
  if (!caseData) return <NotFoundPage />
  // The key gives every case its own fresh state.
  return <GameProvider key={caseData.id} caseData={caseData} />
}

function GameProvider({ caseData }: { caseData: Case }) {
  const [state, dispatch] = useReducer(gameReducer, initialState)

  async function ask(text: string) {
    const suspectId = state.selectedSuspectId
    if (!canAsk(state) || suspectId === null || text.trim() === '') return
    const requestId = crypto.randomUUID()
    dispatch({ type: 'ask', requestId, text })
    try {
      const messages: ChatMessage[] = [...(state.chats[suspectId] ?? []), { role: 'player', text: text.trim() }]
      const reply = await getSuspectReply(caseData.id, suspectId, messages)
      dispatch({ type: 'reply', requestId, text: reply })
    } catch (error) {
      console.error(error)
      dispatch({ type: 'askFailed', requestId })
    }
  }

  const game: Game = { caseData, state, dispatch, ask }
  return <Outlet context={game} />
}
