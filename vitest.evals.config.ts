import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'

// Separate from the unit tests: these call the real Claude API and cost a little money.
export default defineConfig({
  test: {
    include: ['evals/**/*.eval.ts'],
    environment: 'node',
    env: loadEnv('development', process.cwd(), 'ANTHROPIC_'),
    testTimeout: 60_000,
    maxConcurrency: 4,
  },
})
