import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
  // Server tests run in Node, without localStorage.
  if (typeof window !== 'undefined') localStorage.clear()
})
