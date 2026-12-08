import { useEffect, useRef } from 'react'
import type { ChatMessage } from '../types'

type MessageListProps = { messages: ChatMessage[]; suspectName: string; waiting: boolean }

export function MessageList({ messages, suspectName, waiting }: MessageListProps) {
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages.length, waiting])

  return (
    // role="log" is a polite live region: screen readers read new messages aloud.
    <div
      ref={listRef}
      role="log"
      aria-live="polite"
      aria-label={`Conversation with ${suspectName}`}
      tabIndex={0}
      className="flex h-80 flex-col gap-3 overflow-y-auto rounded-lg border border-stone-700 bg-stone-900 p-4"
    >
      {messages.length === 0 && <p className="text-stone-400">Ask {suspectName} your first question.</p>}
      {messages.map((message, index) => (
        // Messages are only ever added at the end, so the index is a stable key.
        <div
          key={index}
          className={`max-w-[85%] rounded-lg px-4 py-2 ${
            message.role === 'player' ? 'self-end bg-amber-900' : 'self-start bg-stone-800'
          }`}
        >
          <p className="text-sm font-semibold text-stone-300">
            {message.role === 'player' ? 'You' : suspectName}
          </p>
          <p className="wrap-anywhere">{message.text}</p>
        </div>
      ))}
      {waiting && <p className="text-stone-400">{suspectName} is thinking…</p>}
    </div>
  )
}
