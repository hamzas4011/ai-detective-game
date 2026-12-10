/** A question the player can ask with one click. */
export interface Suggestion {
  question: string
  /** Used if the AI is unavailable, so that the game can always be played. */
  backupReply: string
  /** The clue that the backup reply reveals. */
  clueId?: string
}

export interface Suspect {
  id: string
  name: string
  personality: string
  alibi: string
  secret: string
  lie: string
  suggestions?: Suggestion[]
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
  /** Set when the AI was unavailable and the reply comes from the case file. */
  backup?: boolean
  /** Set on a reply that revealed a clue the player did not have yet. */
  newClueId?: string
}

/** What /api/interrogate streams to the browser, as one JSON object per line. */
export type InterrogationEvent =
  | { type: 'text'; text: string }
  | { type: 'clue'; clueId: string }
  | { type: 'done' }
  | { type: 'error' }
