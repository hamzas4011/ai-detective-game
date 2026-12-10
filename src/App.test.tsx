import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { cases } from './game/loadCases'
import type { InterrogationEvent } from './types'

const caseData = cases[0]
const [first, second] = caseData.suspects
const button = (name: string) => screen.getByRole('button', { name })

const reply = (text: string, ...events: InterrogationEvent[]) =>
  new Response([...events, { type: 'text', text }, { type: 'done' }].map((e) => `${JSON.stringify(e)}\n`).join(''))

const fetchMock = vi.fn<typeof fetch>()
beforeEach(() => {
  fetchMock.mockReset()
  fetchMock.mockImplementation(async () => reply('I was at home.'))
  vi.stubGlobal('fetch', fetchMock)
})

function renderAt(path: string) {
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
  return userEvent.setup()
}

async function startGame() {
  const user = renderAt(`/case/${caseData.id}`)
  await user.click(button('Start the interrogation'))
  return user
}

describe('home page', () => {
  const daily = { ...caseData, id: 'daily-2026-01-31', title: 'The Daily Murder' }

  it('shows the daily case and opens it', async () => {
    fetchMock.mockImplementation(async () => Response.json(daily))
    const user = renderAt('/')
    await user.click(await screen.findByRole('link', { name: 'Start: The Daily Murder' }))
    expect(await screen.findByRole('heading', { name: 'The Daily Murder' })).toHaveFocus()
    expect(fetchMock.mock.calls.at(-1)?.[0]).toBe('/api/daily?date=2026-01-31')
  })

  it('works without a daily case', async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 503 }))
    renderAt('/')
    expect(screen.getByRole('link', { name: `Start: ${caseData.title}` })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText("Today's case")).not.toBeInTheDocument())
  })

  it('offers to continue a game', async () => {
    await startGame()
    cleanup()
    renderAt('/')
    expect(screen.getByRole('link', { name: `Continue: ${caseData.title}` })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText("Today's case")).not.toBeInTheDocument())
  })
})

describe('interrogation', () => {
  it('shows a not found page for an unknown case', () => {
    renderAt('/case/nope')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('asks a question, shows the reply and counts it', async () => {
    const user = await startGame()
    const input = screen.getByLabelText(`Your question to ${first.name}`)
    // The first suspect is selected, so the player can ask right away.
    expect(input).toHaveFocus()
    await user.type(input, 'Where were you?{Enter}')
    expect(screen.getByText('Where were you?')).toBeInTheDocument()
    expect(screen.getByText('Questions used: 1 of 30')).toBeInTheDocument()
    expect(await screen.findByText('I was at home.')).toBeInTheDocument()
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      caseId: caseData.id,
      suspectId: first.id,
      gameId: expect.any(String),
      messages: [{ role: 'player', text: 'Where were you?' }],
    })
  })

  it('does not count a failed question and can try it again', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 502 }))
    const user = await startGame()
    await user.click(button(`Question ${first.name}`))
    await user.type(screen.getByRole('textbox'), 'Where were you?{Enter}')
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('I was at home.')).toBeInTheDocument()
    expect(screen.getByText('Questions used: 1 of 30')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  })

  it('collects a clue and shows it to another suspect', async () => {
    const [clue] = caseData.clues
    fetchMock.mockImplementationOnce(async () => reply('Oh no.', { type: 'clue', clueId: clue.id }))
    const user = await startGame()
    await user.click(button(`Question ${first.name}`))
    await user.type(screen.getByRole('textbox'), 'What happened?{Enter}')
    expect(await screen.findByText('Oh no.')).toBeInTheDocument()
    expect(screen.getByText(`Clues found: 1 of ${caseData.clues.length}`)).toBeInTheDocument()
    await user.click(button(`Show clue: ${clue.text}`))
    await user.click(button(second.name))
    expect(screen.getByRole('heading', { name: `Questioning ${second.name}` })).toBeInTheDocument()
    expect(await screen.findByText('I was at home.')).toBeInTheDocument()
    expect(screen.getByText('Questions used: 2 of 30')).toBeInTheDocument()
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body)).messages[0].clueId).toBe(clue.id)
  })

  it.each([429, 502])('answers suggested questions even when the AI fails with %s', async (status) => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    fetchMock.mockResolvedValueOnce(new Response(null, { status }))
    const user = await startGame()
    const suggestion = first.suggestions!.find((s) => s.clueId)!
    await user.click(button(suggestion.question))
    expect(screen.getByRole('log')).toHaveFocus()
    expect(await screen.findByText(suggestion.backupReply)).toBeInTheDocument()
    expect(screen.getByText(/this answer is pre-written/)).toBeInTheDocument()
    expect(screen.getByText(`Clues found: 1 of ${caseData.clues.length}`)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: suggestion.question })).not.toBeInTheDocument()
  })

  it('tells the player about the limit', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 429 }))
    const user = await startGame()
    await user.click(button(`Question ${first.name}`))
    await user.type(screen.getByRole('textbox'), 'Where were you?{Enter}')
    expect(await screen.findByText(/reached the limit/)).toBeInTheDocument()
  })

  it('resumes a saved game', async () => {
    const user = await startGame()
    await user.click(button(`Question ${first.name}`))
    await user.type(screen.getByRole('textbox'), 'Where were you?{Enter}')
    await screen.findByText('I was at home.')
    cleanup()
    renderAt(`/case/${caseData.id}`)
    expect(screen.getByText('Questions used: 1 of 30')).toBeInTheDocument()
  })

  it('keeps a separate conversation for each suspect', async () => {
    const user = await startGame()
    await user.click(button(`Question ${first.name}`))
    await user.type(screen.getByRole('textbox'), 'Only for you{Enter}')
    await user.click(button(`Question ${second.name}`))
    expect(screen.queryByText('Only for you')).not.toBeInTheDocument()
    await user.click(button(`Question ${first.name}`))
    expect(screen.getByText('Only for you')).toBeInTheDocument()
  })
})

describe('accusation', () => {
  const culprit = caseData.suspects.find((s) => s.id === caseData.culpritId)!
  const innocent = caseData.suspects.find((s) => s.id !== caseData.culpritId)!

  async function openAccusation() {
    const user = await startGame()
    await user.click(screen.getByRole('link', { name: 'Make an accusation' }))
    return user
  }

  async function accuse(name: string, reasoning = 'The alibi is a lie.') {
    const user = await openAccusation()
    await user.click(screen.getByLabelText(name))
    if (reasoning) await user.type(screen.getByLabelText(/Why do you think so\?/), reasoning)
    await user.click(button('Accuse'))
    return user
  }

  it('shows errors and focuses the first invalid field', async () => {
    const user = await openAccusation()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    expect(document.title).toBe('Make your accusation – AI Detective Game')
    await user.click(button('Accuse'))
    // Only the suspect is required: the reasoning is optional.
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getAllByRole('radio')[0]).toHaveFocus()
  })

  it('can go back and ask more questions', async () => {
    const user = await openAccusation()
    await user.click(screen.getByRole('link', { name: 'Back to the interrogation' }))
    await user.click(button(`Question ${first.name}`))
    await user.type(screen.getByRole('textbox'), 'One more thing{Enter}')
    expect(screen.getByText('Questions used: 1 of 30')).toBeInTheDocument()
  })

  it('solves the case, shows the solution and can play again', async () => {
    const user = await accuse(culprit.name)
    expect(screen.getByRole('heading', { name: 'Case solved!' })).toBeInTheDocument()
    expect(screen.getByText(caseData.solution)).toBeInTheDocument()
    expect(screen.getByText('Score: 600 of 1000')).toBeInTheDocument()
    await user.click(button('Share'))
    expect(await screen.findByText('Copied to the clipboard')).toBeInTheDocument()
    await user.click(button('Play again'))
    expect(button('Start the interrogation')).toBeInTheDocument()
  })

  it('tells the player when the accusation is wrong', async () => {
    await accuse(innocent.name)
    expect(screen.getByRole('heading', { name: 'Wrong suspect' })).toBeInTheDocument()
  })

  it('can accuse without writing a reasoning', async () => {
    await accuse(culprit.name, '')
    expect(screen.getByRole('heading', { name: 'Case solved!' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Your reasoning' })).not.toBeInTheDocument()
  })

  it.each(['accuse', 'result'])('sends /%s to the case when the game has not started', (page) => {
    renderAt(`/case/${caseData.id}/${page}`)
    expect(button('Start the interrogation')).toBeInTheDocument()
  })
})
