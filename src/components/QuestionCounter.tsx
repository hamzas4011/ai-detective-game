
export function QuestionCounter({ used, max }: { used: number; max: number }) {
  return (
    <p className="font-semibold text-amber-300">
      Questions used: {used} of {max}
    </p>
  )
}
