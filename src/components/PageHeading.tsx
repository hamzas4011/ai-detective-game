import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

/**
 * The h1 of a page. Also sets the tab title and moves focus here after navigation,
 * so that keyboard and screen reader users notice that the page changed.
 */
export function PageHeading({ children, className = 'text-3xl' }: { children: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  // React Router gives the very first page the key "default". The browser handles focus there.
  const navigated = useLocation().key !== 'default'

  useEffect(() => {
    if (navigated) ref.current?.focus()
    // Only when the page appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <title>{children === 'AI Detective Game' ? children : `${children} – AI Detective Game`}</title>
      <h1 ref={ref} tabIndex={-1} className={`font-bold ${className}`}>{children}</h1>
    </>
  )
}
