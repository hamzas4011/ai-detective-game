import { MAX_QUESTIONS } from '../game/chatLimits'

export function QuestionCounter({ used }: { used: number }) {
  return (
    <p className="font-semibold text-amber-300">
      Questions used: {used} of {MAX_QUESTIONS}
    </p>
  )
}
