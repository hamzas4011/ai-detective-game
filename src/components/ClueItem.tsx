import type { Clue, Suspect } from '../types'
import { Card } from './Card'
import { Portrait } from './Portrait'

type ClueItemProps = {
  clue: Clue
  /** Who the clue is about, so the player does not have to work it out. */
  suspect: Suspect
  suspectIndex: number
  canShow?: boolean
  /** Without this the clue is only shown, with no button. */
  onShow?: () => void
}

// Small and outlined: confronting is optional, so it should not look like the main action.
const confrontStyles =
  'mt-3 self-start cursor-pointer rounded-md border border-stone-500 px-3 py-1.5 text-sm font-semibold ' +
  'hover:bg-stone-800 aria-disabled:cursor-not-allowed aria-disabled:border-stone-700 aria-disabled:text-stone-400'

export function ClueItem({ clue, suspect, suspectIndex, canShow = false, onShow }: ClueItemProps) {
  return (
    <Card className="flex h-full flex-col p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-amber-200">
        <Portrait seed={suspect.id + suspect.name} index={suspectIndex} name={suspect.name} size={28} />
        About {suspect.name}
      </p>
      <p className="mt-2 grow">{clue.text}</p>
      {onShow && (
        <button
          type="button"
          className={confrontStyles}
          aria-label={`Confront a suspect with: ${clue.text}`}
          aria-disabled={!canShow}
          onClick={() => canShow && onShow()}
        >
          Confront a suspect
        </button>
      )}
    </Card>
  )
}
