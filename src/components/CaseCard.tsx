import { Link } from 'react-router'
import type { Case } from '../types'
import { Card } from './Card'

type CaseCardProps = { caseData: Case; label?: string }

export function CaseCard({ caseData, label }: CaseCardProps) {
  return (
    <Card className="flex h-full flex-col">
      {label && <p className="mb-1 text-sm font-semibold text-amber-300">{label}</p>}
      <h3 className="font-serif text-xl font-bold">{caseData.title}</h3>
      <p className="mt-1 text-sm text-stone-400">{caseData.place} – {caseData.time}</p>
      <p className="mt-3 mb-5 grow">{caseData.description}</p>
      <Link
        to={`/case/${caseData.id}`}
        aria-label={`Start: ${caseData.title}`}
        className="self-start rounded-md bg-amber-400 px-5 py-2.5 font-semibold text-stone-950 hover:bg-amber-300"
      >
        Start
      </Link>
    </Card>
  )
}
