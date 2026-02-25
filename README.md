AI Productivity Prototype

This repository contains a small frontend + backend prototype demonstrating a stronger AI workflow for analyzing user tasks against a stated aim.

Files added:
- server.js — Express backend exposing `/api/analyze` which calls OpenAI and returns structured JSON
- ai_demo.html — simple frontend that posts an `aim` and a newline-separated `tasks` list to `/api/analyze`
- package.json — scripts and dependencies
- login.html — updated to a solid light-blue background (UX polish)

Quick local run

1. Install dependencies

```bash
cd term3
npm install
```

2. Add your OpenAI API key in a `.env` file (or set environment variable) in the project root:

```
OPENAI_API_KEY=sk-...your-key...
OPENAI_MODEL=gpt-4o-mini   # optional; set a model you have access to
```

3. Start server

```bash
npm start
# or for auto-reload during development
npm run dev
```

4. Open the demo

Visit `http://localhost:3000/ai_demo.html` in your browser.

Deployment

- Vercel: Add the project to Vercel, set `OPENAI_API_KEY` and (optionally) `OPENAI_MODEL` in project Environment Variables. Use the `vercel` CLI or GitHub integration to deploy. The `server.js` backend runs as a Serverless Function on Vercel if you adapt it, or use a small Node deployment target like Render or Railway.

- Render / Railway: Create a new web service, set `npm start` as the start command and add environment variables.

Security note

Never expose your OpenAI API key in client-side code. This prototype keeps the key server-side (read from env). For production, use restricted keys and follow least-privilege principles.

Use-case & execution plan (concise)

- Use-case: "Personal AI productivity coach" — user supplies a short aim and tasks; the AI provides prioritized tasks, micro-actions, quick wins, and a short execution plan.

- Execution plan to go live:
  1. Hardening: Add request limits, logging, and input validation on the server.
  2. UX: Wire the real app pages (e.g., `project hack/index.html`) to call `/api/analyze` and display structured suggestions.
  3. Deploy: Push to GitHub and deploy on Vercel/Render. Add environment variables in the host dashboard.
  4. Monitoring & Costs: Add usage tracking and alerts for OpenAI spending.

If you want, I can:
- Wire `project hack/index.html` to use this endpoint directly.
- Convert the server to a Vercel serverless function format.
- Add user auth and store historical analyses.

