<div align="center">

# 🕵️ AI Detective Game

**Question suspects played by AI, find the lie, and accuse the murderer.**<br>
A murder mystery in the browser. Two minutes, no login.

[![Play now](https://img.shields.io/badge/▶_Play_now-ai--detective--game-f59e0b?style=for-the-badge)](https://ai-detective-game-rho.vercel.app/)

[![CI](https://github.com/hamzas4011/ai-detective-game/actions/workflows/ci.yml/badge.svg)](https://github.com/hamzas4011/ai-detective-game/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_4-0f172a?logo=tailwindcss&logoColor=38bdf8)
![Claude API](https://img.shields.io/badge/Claude_API-d97757?logo=anthropic&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000?logo=vercel&logoColor=white)

<img src="docs/demo.gif" alt="A game: questioning three suspects, finding clues, accusing Jonas and solving the case" width="800">

<sub>Recorded with scripted replies in place of the AI.</sub>

</div>

## ✨ Features

- 🎭 **Live AI suspects** that answer in character, lie, and let clues slip
- 📓 **A notebook of clues** you can confront the suspects with
- ⭐ **3 questions per suspect**, a star rating and a share button
- 🛟 **Pre-written answers** if the AI is down, so a game can always be finished
- ♿ **Accessible**: full keyboard use, screen reader support and reduced motion

## 🧠 How it works

**The code owns the truth.** Claude plays one suspect at a time and is only told what that suspect knows. It never learns who the murderer is, so it can't be tricked into giving it away. The accusation is checked against the case file, not by the AI.

```mermaid
flowchart LR
  P([Player]) -- question --> UI[React app]
  UI -- POST /api/interrogate --> API[Vercel function]
  API -- "one suspect's view" --> C[Claude Haiku]
  C -. "tools: register_clue, get_alibi" .-> API
  API -- "streamed reply + verified clues" --> UI
  UI -- accusation --> R{{Case file}}
```

- **Clues are verified:** the server rejects any clue the suspect couldn't know.
- **Cost control:** a small model, prompt caching, a short history, and limits per game, per user and per day (Upstash Redis).
- **Tested:** unit and UI tests with Vitest, axe accessibility checks on every screen, and evals that attack the real AI with trick questions.

## 🚀 Run locally

```sh
npm install
cp .env.example .env   # add your ANTHROPIC_API_KEY
npm run dev
```

`npm test` · `npm run lint` · `npm run build` · `npm run evals`

To add a case, put a JSON file in `src/data/cases/`. It is validated when the game loads.
