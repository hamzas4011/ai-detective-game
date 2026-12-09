import type { Dispatch } from 'react'
import { useOutletContext } from 'react-router'
import type { Case } from '../types'
import type { GameAction, GameState } from './reducer'

export interface Game {
  caseData: Case
  state: GameState
  dispatch: Dispatch<GameAction>
  ask: (text: string, suspectId: string, clueId?: string) => void
}

/** The current game, shared by every page inside CaseLayout. */
export function useGame() {
  return useOutletContext<Game>()
}
