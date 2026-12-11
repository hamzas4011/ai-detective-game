# AI Detective Game

A murder mystery in the browser. Question suspects played by Claude, find the lie, and accuse the murderer. A game takes about two minutes, with no login.

![A game: choosing a case, questioning a suspect, finding a clue and solving the murder](docs/demo.gif)

*Recorded with scripted replies in place of the AI.*

**Try it:** click the suggested questions, then make your accusation.

## Features

- One hand-written case: a murder at a snowed-in mountain hotel
- Suspects who answer live, lie, and let clues slip when pressed
- A notebook of clues you can confront the suspects with
- Three questions per suspect, saved progress, a star rating and a share button
- Pre-written answers if the AI is unavailable, so the game can always be finished
- Full keyboard use, screen reader support and reduced motion

## How it works

**The code owns the truth.** The accusation is checked against the case file, never by the AI. Claude plays one suspect at a time, and is only sent what that suspect knows. It cannot be tricked into revealing the murderer, because it is never told.

| Part | Where |
|---|---|
| Game rules (a reducer and pure functions) | `src/game/` |
| Pages and components | `src/pages/`, `src/components/` |
| Vercel functions | `api/` |
| Prompt, tools and limits | `server/` |
| The case, as a JSON file | `src/data/cases/` |

When you ask a question, `/api/interrogate` sends back the clues and the answer as a stream of events. Claude can call two tools: `register_clue` and `get_alibi`. The code runs them, rejects any clue the suspect could not know, and never shows what Claude writes before a tool call.

**Cost control:** a small model (Claude Haiku), prompt caching, a short history with a summary, and limits per game, per user and per day.

**Tech:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Vitest, Vercel and the Claude API.

## Run it

```sh
npm install
cp .env.example .env   # add your Anthropic API key
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Unit and UI tests, and axe accessibility checks on every screen |
| `npm run lint` | ESLint |
| `npm run build` | Type check and production build |
| `npm run evals` | Attacks the real AI with trick questions. Needs an API key and costs a little |

To add a case, put a JSON file in `src/data/cases/`. It is validated when the game loads.

## Deploy

1. Import the repository in [Vercel](https://vercel.com/new).
2. Add `ANTHROPIC_API_KEY` as an environment variable.
3. Add Upstash Redis from the Vercel Marketplace. Without it the usage limits are not shared between servers.
4. Set a spending limit in the [Claude Console](https://platform.claude.com).
