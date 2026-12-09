import type { ChatMessage } from '../types'

type SuggestedQuestionsProps = {
  questions: string[]
  asked: ChatMessage[]
  canSend: boolean
  onSend: (question: string) => void
}

/** Lets the player ask with one click, without having to think of a question first. */
export function SuggestedQuestions({ questions, asked, canSend, onSend }: SuggestedQuestionsProps) {
  const remaining = questions.filter((q) => !asked.some((m) => m.role === 'player' && m.text === q))

  function send(question: string) {
    if (!canSend) return
    onSend(question)
    // The button disappears, so move focus to where the answer will be.
    document.getElementById('chat-log')?.focus()
  }

  if (remaining.length === 0) return null
  return (
    <ul aria-label="Suggested questions" className="mt-4 flex flex-wrap gap-2">
      {remaining.map((question) => (
        <li key={question}>
          <button
            type="button"
            aria-disabled={!canSend}
            onClick={() => send(question)}
            className="cursor-pointer rounded-full border border-amber-400 px-4 py-2 text-left text-amber-200 hover:bg-stone-800 aria-disabled:cursor-not-allowed aria-disabled:border-stone-600 aria-disabled:text-stone-400"
          >
            {question}
          </button>
        </li>
      ))}
    </ul>
  )
}
