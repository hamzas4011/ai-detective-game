import type { Clue, Suspect } from '../types'
import { ClueItem } from './ClueItem'

type NotebookProps = {
  clues: Clue[]
  total: number
  suspects: Suspect[]
  canShow: boolean
  onShow: (clue: Clue) => void
}

export function Notebook({ clues, total, suspects, canShow, onShow }: NotebookProps) {
  return (
    <section aria-labelledby="notebook-heading">
      <h2 id="notebook-heading" className="text-2xl font-bold">Notebook</h2>
      {/* Announced by screen readers when a new clue appears. */}
      <p role="status" className="mt-2 text-stone-300">Clues found: {clues.length} of {total}</p>
      {clues.length === 0 && (
        <p className="mt-2 text-stone-400">Ask the suspects questions. Clues they let slip appear here.</p>
      )}
      {clues.length > 0 && (
        <p className="mt-2 text-sm text-stone-400">Confront a suspect with a clue to see how they explain it. It uses one question.</p>
      )}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {clues.map((clue) => {
          const index = suspects.findIndex((s) => s.id === clue.suspectId)
          return (
            <li key={clue.id}>
              <ClueItem
                clue={clue}
                suspect={suspects[index]}
                suspectIndex={index}
                canShow={canShow}
                onShow={() => onShow(clue)}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
