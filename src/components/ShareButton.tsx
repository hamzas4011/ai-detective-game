import { useState } from 'react'
import { Button } from './Button'

export function ShareButton({ questionsUsed }: { questionsUsed: number }) {
  const [status, setStatus] = useState('')

  async function share() {
    const count = `${questionsUsed} question${questionsUsed === 1 ? '' : 's'}`
    const text = `I solved the case in ${count} 🔍`
    const url = window.location.origin
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ text, url })
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        setStatus('Copied to the clipboard')
      }
    } catch (error) {
      // AbortError means the player closed the share menu.
      if (!(error instanceof DOMException && error.name === 'AbortError')) setStatus('Could not share')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={share}>Share</Button>
      <p role="status">{status}</p>
    </div>
  )
}
