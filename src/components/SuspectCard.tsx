import type { Suspect } from '../types'
import { Button } from './Button'
import { Card } from './Card'

type SuspectCardProps = {
  suspect: Suspect
  selected?: boolean
  /** Without this the card is only information, with no button. */
  onSelect?: () => void
}

export function SuspectCard({ suspect, selected = false, onSelect }: SuspectCardProps) {
  return (
    <Card className={`flex h-full flex-col ${selected ? 'ring-2 ring-amber-400' : ''}`}>
      <h3 className="text-lg font-bold">{suspect.name}</h3>
      <p className="mt-1 grow text-stone-300">{suspect.personality}</p>
      {onSelect && (
        <Button className="mt-4 self-start" aria-pressed={selected} onClick={onSelect}>
          Question {suspect.name}
        </Button>
      )}
    </Card>
  )
}
