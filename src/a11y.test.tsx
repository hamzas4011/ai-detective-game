import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { cases } from './game/loadCases'

/**
 * Runs the axe accessibility rules on every screen of the game.
 * Colour contrast is left out: jsdom does not draw the page, so axe cannot measure it.
 */
const caseData = cases[0]
const [first, second] = caseData.suspects
const button = (name: string) => screen.getByRole('button', { name })

async function expectNoViolations() {
  const { violations } = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })
  const summary = violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)
  expect(summary).toEqual([])
}

const reply = (text: string, clueId?: string) =>
  new Response(
    [...(clueId ? [{ type: 'clue', clueId }] : []), { type: 'text', text }, { type: 'done' }]
      .map((e) => `${JSON.stringify(e)}\n`)
      .join(''),
  )

beforeEach(() => {
  const fetchMock = vi.fn<typeof fetch>(async () => reply('I was in the kitchen.', caseData.clues[0].id))
  vi.stubGlobal('fetch', fetchMock)
})

async function startGame() {
  render(<MemoryRouter initialEntries={[`/case/${caseData.id}`]}><App /></MemoryRouter>)
  await screen.findByRole('heading', { name: `Questioning ${first.name}` })
  return userEvent.setup()
}

describe('accessibility', () => {
  it('has no problems at the start of the game', async () => {
    await startGame()
    await expectNoViolations()
  })

  it('has no problems during the interrogation, with a clue in the notebook', async () => {
    const user = await startGame()
    await user.type(screen.getByRole('textbox'), 'Where were you?{Enter}')
    await screen.findByText('I was in the kitchen.')
    await user.click(button(`Question ${second.name}`))
    await expectNoViolations()
  })

  it('has no problems in the confront dialog', async () => {
    const user = await startGame()
    await user.type(screen.getByRole('textbox'), 'Where were you?{Enter}')
    await screen.findByText('I was in the kitchen.')
    await user.click(button(`Confront a suspect with: ${caseData.clues[0].text}`))
    await expectNoViolations()
  })

  it('has no problems on the accusation page, also with an error', async () => {
    const user = await startGame()
    await user.click(screen.getAllByRole('link', { name: 'Make an accusation' })[0])
    await expectNoViolations()
    await user.click(button('Accuse'))
    await expectNoViolations()
  })

  it.each([
    ['a right', caseData.suspects.find((s) => s.id === caseData.culpritId)!],
    ['a wrong', caseData.suspects.find((s) => s.id !== caseData.culpritId)!],
  ])('has no problems on the result page after %s accusation', async (_name, accused) => {
    const user = await startGame()
    await user.click(screen.getAllByRole('link', { name: 'Make an accusation' })[0])
    await user.click(screen.getByLabelText(accused.name))
    await user.click(button('Accuse'))
    await screen.findByRole('heading', { level: 1 })
    await expectNoViolations()
  })

  it('has no problems on the page not found', async () => {
    render(<MemoryRouter initialEntries={['/nope']}><App /></MemoryRouter>)
    await expectNoViolations()
  })
})
