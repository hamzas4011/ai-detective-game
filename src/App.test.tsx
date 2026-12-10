import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { QUESTIONS_PER_SUSPECT } from './game/chatLimits'
import { maxQuestions } from './game/logic'
import { cases } from './game/loadCases'
import type { InterrogationEvent } from './types'

const caseData = cases[0]
const [first, second] = caseData.suspects
const MAX = maxQuestions(caseData)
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

/** Opening the case starts the game: there is no start button. */
async function startGame() {
  const user = renderAt(`/case/${caseData.id}`)
  await screen.findByRole('heading', { name: `Questioning ${first.name}` })
  return user
}

describe('start', () => {
  it('goes straight into the interrogation, with no front page', async () => {
    renderAt('/')
    expect(await screen.findByRole('heading', { level: 1, name: caseData.title })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: `Questioning ${first.name}` })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'How to play' })).toBeInTheDocument()
  })
})

describe('interrogation', () => {
  it('shows a not found page for an unknown case', () => {
    renderAt('/case/nope')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('asks a question, shows the reply and counts it', async () => {
    const user = await startGame()
    // The first suspect is selected, so the player can ask right away.
    const input = screen.getByLabelText(`Your question to ${first.name}`)
    await user.type(input, 'Where were you?{Enter}')
    expect(screen.getByText('Where were you?')).toBeInTheDocument()
    expect(screen.getByText(`Questions used: 1 of ${MAX}`)).toBeInTheDocument()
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
    expect(screen.getByText(`Questions used: 1 of ${MAX}`)).toBeInTheDocument()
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
    const about = caseData.suspects.find((s) => s.id === clue.suspectId)!
    expect(screen.getByRole('region', { name: 'Notebook' })).toHaveTextContent(`About ${about.name}`)
    // The chat says so too, as the notebook is below the chat on a phone.
    expect(screen.getByRole('log')).toHaveTextContent(`New clue in your notebook: ${clue.text}`)
    await user.click(button(`Confront a suspect with: ${clue.text}`))
    await user.click(button(second.name))
    expect(screen.getByRole('heading', { name: `Questioning ${second.name}` })).toBeInTheDocument()
    expect(await screen.findByText('I was at home.')).toBeInTheDocument()
    expect(screen.getByText(`Questions used: 2 of ${MAX}`)).toBeInTheDocument()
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
    expect(screen.getByText(`Questions used: 1 of ${MAX}`)).toBeInTheDocument()
  })

  it('starts over mid-game with one click', async () => {
    const [clue] = caseData.clues
    fetchMock.mockImplementationOnce(async () => reply('Oh no.', { type: 'clue', clueId: clue.id }))
    const user = await startGame()
    await user.type(screen.getByRole('textbox'), 'What happened?{Enter}')
    await screen.findByText('Oh no.')
    await user.click(button('Start over'))
    expect(await screen.findByText(`Questions used: 0 of ${MAX}`)).toBeInTheDocument()
    expect(screen.getByText(`Clues found: 0 of ${caseData.clues.length}`)).toBeInTheDocument()
    expect(screen.queryByText('Oh no.')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: `Questioning ${first.name}` })).toBeInTheDocument()
    // Keyboard users are not sent back to the top of the page.
    expect(button('Start over')).toHaveFocus()
  })

  it('gives each suspect their own questions, then offers the accusation', async () => {
    const user = await startGame()
    let used = 0
    for (const s of caseData.suspects) {
      await user.click(button(`Question ${s.name}`))
      for (let i = 1; i <= QUESTIONS_PER_SUSPECT; i++) {
        await user.type(screen.getByRole('textbox'), `Question ${i}{Enter}`)
        await screen.findByText(`Questions used: ${++used} of ${MAX}`)
        await waitFor(() => expect(screen.queryByText(/is thinking/)).not.toBeInTheDocument())
      }
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
      expect(within(button(`Question ${s.name}`).closest('div')!).getByText('No questions left')).toBeInTheDocument()
      if (s !== caseData.suspects.at(-1)) expect(screen.getByText(/Question another suspect/)).toBeInTheDocument()
    }
    expect(screen.getByText(/no questions left\. It is time/)).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Make an accusation' })).toHaveLength(2)
  })

  it('shows which suspect is being questioned', async () => {
    const user = await startGame()
    const card = (name: string) => button(`Question ${name}`).closest('div')!
    expect(within(card(first.name)).getByText('Questioning now')).toBeInTheDocument()
    await user.click(button(`Question ${second.name}`))
    expect(within(card(second.name)).getByText('Questioning now')).toBeInTheDocument()
    expect(screen.getAllByText('Questioning now')).toHaveLength(1)
  })

  it('keeps a separate conversation for each suspect', async () => {
    const user = await startGame()
    await user.click(button(`Question ${first.name}`))
    await user.type(screen.getByRole('textbox'), 'Only for you{Enter}')
    await user.click(button(`Question ${second.name}`))
    // Choosing a suspect moves focus to the input, so the player can type at once.
    expect(screen.getByLabelText(`Your question to ${second.name}`)).toHaveFocus()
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

  it('shows the clues found, and says so when there are none', async () => {
    const [clue] = caseData.clues
    fetchMock.mockImplementationOnce(async () => reply('Oh no.', { type: 'clue', clueId: clue.id }))
    const user = await startGame()
    await user.click(button(`Question ${first.name}`))
    await user.click(screen.getByRole('link', { name: 'Make an accusation' }))
    expect(screen.getByText('You have not found any clues yet.', { exact: false })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Question the suspects' }))
    await user.type(screen.getByRole('textbox'), 'What happened?{Enter}')
    await screen.findByText('Oh no.')
    await user.click(screen.getByRole('link', { name: 'Make an accusation' }))
    expect(screen.getByText(clue.text)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Confront/ })).not.toBeInTheDocument()
  })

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
    expect(screen.getByText(`Questions used: 1 of ${MAX}`)).toBeInTheDocument()
  })

  it('solves the case, shows the solution and can play again', async () => {
    const user = await accuse(culprit.name)
    expect(screen.getByRole('heading', { name: 'Case solved!' })).toBeInTheDocument()
    expect(screen.getByText(caseData.solution)).toBeInTheDocument()
    // No clues found: right, but only a lucky guess.
    expect(screen.getByText(/1 of 3 stars/).closest('p')).toHaveTextContent('1 of 3 stars: Lucky guess')
    expect(screen.getByText(`0 questions · 0 of ${caseData.clues.length} clues found`)).toBeInTheDocument()
    // Every clue is listed, so the player learns which ones mattered.
    expect(screen.getAllByText(/Missed, /)).toHaveLength(caseData.clues.length)
    expect(screen.getAllByText(/points to the murderer\./).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/a red herring\./).length).toBeGreaterThan(0)
    await user.click(button('Share'))
    expect(await screen.findByText('Copied to the clipboard')).toBeInTheDocument()
    await user.click(button('Play again'))
    expect(await screen.findByText(`Questions used: 0 of ${MAX}`)).toBeInTheDocument()
  })

  it('tells the player when the accusation is wrong', async () => {
    await accuse(innocent.name)
    expect(screen.getByRole('heading', { name: 'Wrong suspect' })).toBeInTheDocument()
    expect(screen.getByText(`${innocent.name} is innocent. The murderer was ${culprit.name}.`)).toBeInTheDocument()
    expect(screen.getByText(/0 of 3 stars/).closest('p')).toHaveTextContent('0 of 3 stars: The murderer got away')
  })

  it('can accuse without writing a reasoning', async () => {
    await accuse(culprit.name, '')
    expect(screen.getByRole('heading', { name: 'Case solved!' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Your reasoning' })).not.toBeInTheDocument()
  })

  it.each(['accuse', 'result'])('sends /%s to the case when the game has not started', async (page) => {
    renderAt(`/case/${caseData.id}/${page}`)
    expect(await screen.findByRole('heading', { name: `Questioning ${first.name}` })).toBeInTheDocument()
  })
})
