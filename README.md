# Öğretmen Asistanı

A Turkish-language assistant for teachers. It covers lesson plans, exams, rubrics, parent letters and official documents, with EKYS exam practice and Claude-powered drafting. Records stay in the browser's localStorage.

Built with [React](https://react.dev) 19 and [Vite](https://vite.dev) 8. Deployed on [Vercel](https://vercel.com).

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) 20.19+ and npm

### Installation

```powershell
git clone <repository-url>
cd ogretmen-asistan-
npm install
npm run dev
```

### Scripts

| Command           | What it does                                      |
| ----------------- | ------------------------------------------------- |
| `npm run dev`     | Start the dev server with hot reload (http://localhost:5173) |
| `npm run build`   | Build for production into `dist/`                 |
| `npm run preview` | Serve the production build locally                |
| `npm run lint`    | Lint the code with oxlint                         |

### AI features

The chat, "Taslak iste", level adaptation and EKYS question suggestions call Claude (`claude-opus-5-5`) through
`server/ai.js`. The API key never reaches the browser.

- **Locally:** `vite.config.js` mounts the handler at `/api/ai`. To set up credentials, run `ant auth login` or put
  `ANTHROPIC_API_KEY=...` in `.env.local` (git-ignored), then restart `npm run dev`. A password is optional here:
  setting `APP_PASSWORD` in `.env.local` turns it on.
- **On Vercel:** `api/ai.js` serves the same handler, and a password is required. If `APP_PASSWORD` is unset, AI requests
  get a 503. Users enter the password under *Profilim > Yapay zekâ erişimi*, and it is sent in the `X-App-Password` header.

## Deployment (Vercel)

1. Push to a **private** GitHub repository. It must be private because `src/data.js` contains a personal default profile.
2. Import the repository in Vercel. `vercel.json` sets the framework, the build, and `maxDuration` for the AI function.
3. Set the environment variables `ANTHROPIC_API_KEY` and `APP_PASSWORD`, then deploy.
4. To move existing records, use *Profilim > Yedekleme*. It exports them to a JSON backup that you then import on the new site.

Step-by-step instructions in Turkish are in [KURULUM.md](KURULUM.md).

## Project structure

```
ogretmen-asistani/
├── api/ai.js         # Vercel function → server/ai.js (password required)
├── server/ai.js      # Claude handler: validation, KVKK checks, streaming
├── src/
│   ├── components/   # Shared UI (forms, export buttons, backup, EKYS)
│   ├── pages/        # Pages (home, chat, profile, records…)
│   ├── templates.js  # Template-based documents
│   ├── ekys.js       # EKYS question bank and scoring
│   ├── export.js     # PDF (print) and Word (.docx) export
│   ├── storage.js    # localStorage helpers and backup
│   └── main.jsx      # Entry point
├── index.html
├── vercel.json
└── vite.config.js
```

## License

All rights reserved.
