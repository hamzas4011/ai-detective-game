import { useEffect, useRef } from 'react'
import type { ChatMessage, Clue } from '../types'
import { Portrait } from './Portrait'

type MessageListProps = {
  messages: ChatMessage[]
  suspectName: string
  /** Gives the same portrait as on the suspect card. */
  portraitSeed: string
  portraitIndex: number
  /** The reply so far, or null when we are not waiting for one. */
  pendingText: string | null
  /** Lets a reply say which clue it revealed. */
  clues: Clue[]
}

export function MessageList({ messages, suspectName, portraitSeed, portraitIndex, pendingText, clues }: MessageListProps) {
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages.length, pendingText])

  return (
    // role="log" is a polite live region: screen readers read new messages aloud.
    <div
      id="chat-log"
      ref={listRef}
      role="log"
      aria-live="polite"
      aria-label={`Conversation with ${suspectName}`}
      tabIndex={0}
      // Small while empty, grows with the conversation, then scrolls.
      className="flex max-h-80 min-h-28 flex-col gap-3 overflow-y-auto rounded-lg border border-stone-700 bg-stone-900 p-4"
    >
      {messages.length === 0 && <p className="text-stone-400">Ask {suspectName} your first question.</p>}
      {messages.map((message, index) => (
        // Messages are only ever added at the end, so the index is a stable key.
        <div
          key={index}
          className={`flex max-w-[85%] items-start gap-2 ${message.role === 'player' ? 'self-end' : 'self-start'}`}
        >
          {message.role === 'suspect' && <Portrait seed={portraitSeed} index={portraitIndex} name={suspectName} size={36} />}
          <div className={`min-w-0 rounded-lg px-4 py-2 ${message.role === 'player' ? 'bg-amber-900' : 'bg-stone-800'}`}>
          <p className="text-sm font-semibold text-stone-300">
            {message.role === 'player' ? 'You' : suspectName}
          </p>
          <p className="wrap-anywhere">{message.text}</p>
          {message.backup && <p className="mt-1 text-sm text-stone-400">The AI is busy, so this answer is pre-written.</p>}
          {message.newClueId && (
            // Shown where the player is looking: the notebook is further down the page.
            <p className="mt-2 border-t border-stone-600 pt-2 text-sm text-amber-200">
              🔎 New clue in your notebook: {clues.find((c) => c.id === message.newClueId)?.text}
            </p>
          )}
          </div>
        </div>
      ))}
      {pendingText === '' && <p className="text-stone-400">{suspectName} is thinking…</p>}
      {pendingText && (
        // Hidden from screen readers: they get the whole reply when it is finished, not every fragment.
        <div aria-hidden="true" className="flex max-w-[85%] items-start gap-2 self-start">
          <Portrait seed={portraitSeed} index={portraitIndex} name={suspectName} size={36} />
          <div className="min-w-0 rounded-lg bg-stone-800 px-4 py-2">
            <p className="text-sm font-semibold text-stone-300">{suspectName}</p>
            <p className="wrap-anywhere">{pendingText}</p>
          </div>
        </div>
      )}
    </div>
  )
}
