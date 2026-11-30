import type { Suspect } from '../types';

type SuspectCardProps = {
    suspect: Suspect
}

export function SuspectCard({ suspect }: SuspectCardProps) {
    return (
        <div>
            <h3 className="text-lg font-bold">{suspect.name}</h3>
            <p>{suspect.personality}</p>
        </div>
    )
}