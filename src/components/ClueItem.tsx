import type { Clue } from '../types'
import { Button } from './Button'
import { Card } from './Card'

type ClueItemProps = { clue: Clue; canShow: boolean; onShow: () => void }

export function ClueItem({ clue, canShow, onShow }: ClueItemProps) {
  return (
    <Card className="flex h-full flex-col">
      <p className="grow">{clue.text}</p>
      <Button
        className="mt-4 self-start"
        aria-label={`Confront a suspect with: ${clue.text}`}
        aria-disabled={!canShow}
        onClick={() => canShow && onShow()}
      >
        Confront a suspect
      </Button>
    </Card>
  )
}
