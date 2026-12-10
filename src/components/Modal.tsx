import { useEffect, useId, useRef, type ReactNode } from 'react'
import { secondaryButtonStyles } from './buttonStyles'

type ModalProps = { title: string; onClose: () => void; children: ReactNode }

/** Render it to open it. The native dialog gives us the focus trap, Escape and the backdrop. */
export function Modal({ title, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const opener = document.activeElement
    if (ref.current && !ref.current.open) ref.current.showModal()
    return () => {
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-full max-w-md rounded-lg border border-stone-600 bg-stone-900 p-6 text-stone-100 backdrop:bg-black/70"
    >
      <h2 id={titleId} className="mb-4 text-2xl font-bold">{title}</h2>
      {children}
      <button type="button" className={`${secondaryButtonStyles} mt-6`} onClick={onClose}>Cancel</button>
    </dialog>
  )
}
