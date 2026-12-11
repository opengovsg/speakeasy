# SpeakEasy

Readability checker for government and public text. Paste content, score Flesch-Kincaid, then rewrite toward Secondary 1-2.

## Setup

- Bun 1.4.5+ (`.bun-version`)
- `bun install`
- Copy `.env.example` to `.env`
- `AI_GATEWAY_API_KEY` — Vercel AI Gateway
- `KV_REST_API_URL` and `KV_REST_API_TOKEN` — Upstash Redis (rate limits)
- `NODEJS_HELPERS=0` for local `vercel dev` so the API can read request bodies

`bun run start` runs `vercel dev` (frontend and API). `bun run dev` is the frontend only.

This is an experimental prototype for OGP's 2026 Hack for Public Good.
