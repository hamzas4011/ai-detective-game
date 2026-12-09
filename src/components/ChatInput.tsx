import { useId, useState, type FormEvent } from 'react'
import { MAX_QUESTION_LENGTH } from '../game/chatLimits'
import { Button } from './Button'

type ChatInputProps = { suspectName: string; canSend: boolean; onSend: (text: string) => void }

export function ChatInput({ suspectName, canSend, onSend }: ChatInputProps) {
  const [text, setText] = useState('')
  const id = useId()
  const disabled = !canSend || text.trim() === ''

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (disabled) return
    onSend(text)
    setText('')
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4">
      <label htmlFor={id} className="font-semibold">Your question to {suspectName}</label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        {/* Focused on mount: this appears because the player chose to question someone. */}
        <input
          id={id}
          autoFocus
          autoComplete="off"
          maxLength={MAX_QUESTION_LENGTH}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="grow rounded-md border border-stone-500 bg-stone-900 px-4 py-2.5"
        />
        {/* aria-disabled instead of disabled, so keyboard focus is not lost while waiting. */}
        <Button type="submit" aria-disabled={disabled}>Ask</Button>
      </div>
    </form>
  )
}
