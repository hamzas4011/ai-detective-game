import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// jsdom does not implement showModal yet.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true
  }
}

afterEach(() => {
  cleanup()
  // Server tests run in Node, without localStorage.
  if (typeof window !== 'undefined') localStorage.clear()
})
