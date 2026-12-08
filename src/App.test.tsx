import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from './App'
import { cases } from './game/loadCases'

const caseData = cases[0]
const [first, second] = caseData.suspects
const button = (name: string) => screen.getByRole('button', { name })

function renderAt(path: string) {
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
  return userEvent.setup()
}

async function startGame() {
  const user = renderAt(`/case/${caseData.id}`)
  await user.click(button('Start the interrogation'))
  return user
}

describe('interrogation', () => {
  it('shows a not found page for an unknown case', () => {
    renderAt('/case/nope')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('asks a question, shows the reply and counts it', async () => {
    const user = await startGame()
    await user.click(button(`Question ${first.name}`))
    const input = screen.getByLabelText(`Your question to ${first.name}`)
    expect(input).toHaveFocus()
    await user.type(input, 'Where were you?{Enter}')
    expect(screen.getByText('Where were you?')).toBeInTheDocument()
    expect(screen.getByText('Questions used: 1 of 30')).toBeInTheDocument()
    expect(await screen.findByText(/already told you/, {}, { timeout: 2000 })).toBeInTheDocument()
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
