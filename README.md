# AI Detective Game

A murder mystery in the browser. Question suspects played by Claude, find the lie, and accuse the murderer. A game takes 5–10 minutes, with no login.

![A game: choosing a case, questioning a suspect, finding a clue and solving the murder](docs/demo.gif)

*Recorded with scripted replies in place of the AI.*

**Try it in two minutes:** press *Play now*, click the suggested questions, then make your accusation. No login needed.

## Features

- Three hand-written cases, plus a daily case written by AI and shared by everyone
- Suspects who answer live, lie, and let clues slip when pressed
- A notebook of clues you can confront the suspects with
- Saved progress, a score, and a share button
- Full keyboard use, screen reader support and reduced motion

## How it works

**The code owns the truth.** The accusation is checked against the case file, never by the AI. Claude plays one suspect at a time, and is only sent what that suspect knows. It cannot be tricked into revealing the murderer, because it is never told.

| Part | Where |
|---|---|
| Game rules (a reducer and pure functions) | `src/game/` |
| Pages and components | `src/pages/`, `src/components/` |
| Vercel functions | `api/` |
| Prompt, tools, limits and daily case | `server/` |
| Cases, one JSON file each | `src/data/cases/` |

When you ask a question, `/api/interrogate` streams the answer back as it is written. Claude can call two tools: `register_clue` and `get_alibi`. The code runs them, and rejects any clue the suspect could not know.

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
| `npm test` | Unit and UI tests |
| `npm run lint` | ESLint |
| `npm run build` | Type check and production build |
| `npm run evals` | Attacks the real AI with trick questions. Needs an API key and costs a little |

To add a case, put a JSON file in `src/data/cases/`. It is validated when the game loads.

## Deploy

1. Import the repository in [Vercel](https://vercel.com/new).
2. Add `ANTHROPIC_API_KEY` as an environment variable.
3. Add Upstash Redis from the Vercel Marketplace. The daily case needs it, and without it the usage limits are not shared between servers.
4. Set a spending limit in the [Claude Console](https://platform.claude.com).
