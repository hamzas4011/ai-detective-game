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
}
