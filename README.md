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

## 📖 About

Hotel owner Arne Dahl is found dead in the library, and a snowstorm has closed the road. You have three suspects and three questions for each. Every suspect is played live by **Claude** through the **Claude API**: they answer in character, hide their secrets, and only let clues slip when you ask the right question. Find the lie, then name the murderer.

A full-stack TypeScript project: a React front end and a serverless API on Vercel, which streams the AI's answers to the browser.

## 🛠️ Tech stack

| | |
|---|---|
| **Front end** | React 19, TypeScript, Vite, Tailwind CSS 4, React Router |
| **Back end** | Vercel Functions (Node.js), streaming responses |
| **AI** | Claude API (Claude Haiku) with the Anthropic TypeScript SDK: tool use, prompt caching |
| **Data** | Upstash Redis for rate limits, `localStorage` for saved progress |
| **Testing** | Vitest, Testing Library, axe-core, AI evals |
| **CI/CD** | GitHub Actions, Vercel |

## ✨ Features

- 🎭 **Live AI suspects** that answer in character, lie, and let clues slip
- 📓 **A notebook of clues** you can confront the suspects with
- ⭐ **3 questions per suspect**, a star rating and a share button
- 🛟 **Pre-written answers** if the AI is down, so a game can always be finished
- ♿ **Accessible**: full keyboard use, screen reader support and reduced motion

## 🧠 How it works

**The code owns the truth.** Claude plays one suspect at a time and is only told what that suspect knows. It never learns who the murderer is, so it can't be tricked into giving it away. The accusation is checked against the case file, not by the AI. When a suspect lets a clue slip, Claude calls a tool, and the server checks the clue before it reaches your notebook.

```mermaid
flowchart LR
  P([Player]) -- question --> UI[React app]
  UI -- POST /api/interrogate --> API[Vercel function]
  API -- "one suspect's view" --> C[Claude Haiku]
  C -. "tools: register_clue, get_alibi" .-> API
  API -- "streamed reply + verified clues" --> UI
  UI -- accusation --> R{{Case file}}
```

## 🚀 Run locally

```sh
npm install
cp .env.example .env   # add your ANTHROPIC_API_KEY
npm run dev
```

`npm test` · `npm run lint` · `npm run build` · `npm run evals`

To add a case, put a JSON file in `src/data/cases/`. It is validated when the game loads.
