import type { Suspect } from '../types'
import { Button } from './Button'
import { Card } from './Card'
import { Portrait } from './Portrait'

type SuspectCardProps = {
  suspect: Suspect
  /** The suspect's place in the case, for the portrait's colour. */
  index: number
  selected?: boolean
  /** Shown once the game has started. */
  questionsLeft?: number
  /** Without this the card is only information, with no button. */
  onSelect?: () => void
}

export function SuspectCard({ suspect, index, selected = false, questionsLeft, onSelect }: SuspectCardProps) {
  return (
    <Card className={`flex h-full flex-col ${selected ? 'ring-2 ring-amber-400' : ''}`}>
      <div className="flex items-center gap-4">
        <Portrait seed={suspect.id + suspect.name} index={index} name={suspect.name} size={64} />
        <div>
          <h3 className="text-lg font-bold">{suspect.name}</h3>
          {/* The ring alone is easy to miss, and is not seen by screen readers. */}
          {selected && <p className="text-sm font-semibold text-amber-300">Questioning now</p>}
        </div>
      </div>
      <p className="mt-3 grow text-stone-300">{suspect.personality}</p>
      {questionsLeft !== undefined && (
        <p className="mt-3 text-sm text-stone-400">
          {questionsLeft === 0 ? 'No questions left' : `${questionsLeft} question${questionsLeft === 1 ? '' : 's'} left`}
        </p>
      )}
      {onSelect && (
        <Button className="mt-4 self-start" aria-pressed={selected} onClick={onSelect}>
          Question {suspect.name}
        </Button>
      )}
    </Card>
  )
}
