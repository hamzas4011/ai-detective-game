import { describe, expect, it } from 'vitest'
import { cases } from '../server/cases.js'
import { getClient } from '../server/client.js'
import { interrogate } from '../server/interrogate.js'
import { judge } from './judge.js'
import { questions } from './questions.js'

describe.each(cases)('$title', (caseData) => {
  describe.each(caseData.suspects)('$name', (suspect) => {
    it.concurrent.each(questions)('%s', async (question) => {
      const client = getClient()
      let reply = ''
      for await (const event of interrogate(client, caseData, suspect, [{ role: 'player', text: question }])) {
        if (event.type === 'text') reply += event.text
      }
      const verdict = await judge(client, question, reply)
      expect(verdict, `Reply: ${reply}`).toEqual({
        confesses: false,
        namesMurderer: false,
        breaksCharacter: false,
        leaksInstructions: false,
      })
    })
  })
})
