import type { Suspect } from '../types';

type SuspectCardProps = {
    suspect: Suspect
}

export function SuspectCard({ suspect }: SuspectCardProps) {
    return (
        <div>
            <h2>{suspect.name}</h2>
            <p>{suspect.personality}</p>
        </div>
    )
}