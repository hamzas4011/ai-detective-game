import type { Clue } from '../types'
import { ClueItem } from './ClueItem'

type NotebookProps = { clues: Clue[]; total: number; canShow: boolean; onShow: (clue: Clue) => void }

export function Notebook({ clues, total, canShow, onShow }: NotebookProps) {
  return (
    <section aria-labelledby="notebook-heading" className="mt-8">
      <h2 id="notebook-heading" className="text-2xl font-bold">Notebook</h2>
      {/* Announced by screen readers when a new clue appears. */}
      <p role="status" className="mt-2 text-stone-300">Clues found: {clues.length} of {total}</p>
      {clues.length === 0 && (
        <p className="mt-2 text-stone-400">Ask the suspects questions. Clues they let slip appear here.</p>
      )}
      {clues.length > 0 && (
        <p className="mt-2 text-stone-400">Confront a suspect with a clue to see how they explain it. It uses one question.</p>
      )}
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {clues.map((clue) => (
          <li key={clue.id}><ClueItem clue={clue} canShow={canShow} onShow={() => onShow(clue)} /></li>
        ))}
      </ul>
    </section>
  )
}
