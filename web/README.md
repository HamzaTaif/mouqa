# Mauqa Web Application

Full-stack student opportunity discovery and scam-screening application inside `web/`, using the shared 3D models, fallback images, and fonts from `../assets/`.

## Requirements

- **Node.js 24+** (uses built-in `node:sqlite`, `node:test`, and native `fetch` with zero external npm dependencies).

## Run Locally

From `E:\mouqa\web`:

```powershell
copy .env.example .env
npm start
```

Or double-click `START-WINDOWS.cmd`, then open **http://127.0.0.1:3000**.

- Local accounts, sessions, password resets, and reminders are stored in `web/.data/mauqa.sqlite`.
- Backend, database, AI, test, and `../blender/` files are blocked from static HTTP routes.

## Environment Variables (`web/.env`)

- `TURSO_DATABASE_URL` & `TURSO_AUTH_TOKEN`: Required in production (Vercel) for persistent libSQL/Turso database storage. Left blank locally, the server uses SQLite.
- `OPENAI_API_KEY` & `OPENAI_MODEL` (optional): Enables server-side LLM planning for Pip (only when signed-in users opt in; personal identifiers are redacted). Without it, Pip runs locally with deterministic bilingual planning.
- `RESEND_API_KEY` & `MAIL_FROM` (optional): Enables scheduled email reminders and password reset emails. Without them, reminders export `.ics` calendar files locally and password reset uses localhost demo codes only on `127.0.0.1`/`localhost`.
- `MAUQA_OFFLINE=1` (optional): Disables outbound fetches to official scholarship/internship providers and uses the curated directory only.

## Run Tests

```powershell
cd E:\mouqa\web
npm test
```

## Deploy to Vercel

1. Set the Vercel project **Root Directory** to `web` and Framework Preset to **Other** (Node.js `24.x`).
2. `web/vercel.json` runs `node build.mjs` (which copies safe client files and `../assets` into `web/public` during build), serves `public/`, and exposes `/api/mauqa`.
3. Configure `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (and optionally `OPENAI_API_KEY`, `RESEND_API_KEY`, `MAIL_FROM`) in Vercel Environment Variables.
