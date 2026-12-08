import type { ReactNode } from 'react'

type CardProps = { children: ReactNode; className?: string }

export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`rounded-lg border border-stone-700 bg-stone-900 p-5 ${className}`}>{children}</div>
  )
}
