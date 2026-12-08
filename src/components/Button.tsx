import type { ComponentProps } from 'react'
import { buttonStyles } from './buttonStyles'

export function Button({ className = '', type = 'button', ...props }: ComponentProps<'button'>) {
  return <button type={type} className={`${buttonStyles} ${className}`} {...props} />
}
