export interface Suspect {
  id: string
  name: string
  personality: string
  alibi: string
  secret: string
  lie: string
}

export interface Clue {
  id: string
  text: string
  suspectId: string
  /** Other suspects who can also reveal this clue. */
  knownBy?: string[]
}

export interface Case {
  id: string
  title: string
  description: string
  time: string
  place: string
  suspects: Suspect[]
  culpritId: string
  clues: Clue[]
  solution: string
}

export type GamePhase = 'start' | 'interrogation' | 'accusation' | 'end'

export interface ChatMessage {
  role: 'player' | 'suspect'
  text: string
  /** Set when the player shows a clue from the notebook. */
  clueId?: string
}

/** What /api/interrogate streams to the browser, as one JSON object per line. */
export type InterrogationEvent =
  | { type: 'text'; text: string }
  | { type: 'clue'; clueId: string }
  | { type: 'done' }
  | { type: 'error' }
