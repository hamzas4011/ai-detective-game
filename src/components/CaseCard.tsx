import { Link } from 'react-router'
import { loadGame } from '../game/storage'
import type { Case } from '../types'
import { buttonStyles } from './buttonStyles'
import { Card } from './Card'

type CaseCardProps = { caseData: Case; label?: string }

export function CaseCard({ caseData, label }: CaseCardProps) {
  const { phase } = loadGame(caseData)
  const action = phase === 'start' ? 'Start' : phase === 'end' ? 'See result' : 'Continue'
  return (
    <Card className="flex h-full flex-col">
      {label && <p className="mb-1 text-sm font-semibold text-amber-300">{label}</p>}
      <h3 className="font-serif text-xl font-bold">{caseData.title}</h3>
      <p className="mt-1 text-sm text-stone-400">{caseData.place} – {caseData.time}</p>
      <p className="mt-3 mb-5 grow">{caseData.description}</p>
      <Link
        to={`/case/${caseData.id}`}
        aria-label={`${action}: ${caseData.title}`}
        className={`${buttonStyles} self-start`}
      >
        {action}
      </Link>
    </Card>
  )
}
