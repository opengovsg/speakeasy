# SpeakEasy

A text readability analysis tool that helps make government and public communications more accessible. Paste or type content, run a readability analysis (Flesch-Kincaid), then generate a simplified version aimed at Secondary 1-2 (ages 13-14) reading level.

## Features

- **Readability Analysis**: Calculates Flesch-Kincaid grade level, reading ease, and supporting stats
- **Jargon Detection**: Identifies technical terms
- **Acronym Detection**: Finds acronyms that may need explanation
- **Long Sentence Detection**: Highlights sentences with 20+ words
- **Prompt Injection Protection**: Rejects instruction-like inputs (blocklist/patterns + PromptShield + guardrail classification)
- **AI-Powered Improvement**: Generates a Secondary 1-2 rewrite (aiming for Flesch Reading Ease 60+)

## Tech Stack

SpeakEasy is built with modern TypeScript and leverages the following technologies:

### Core

- 🔷 **TypeScript** - Type-safe development with ES2020 target
- 🚀 **Bun** - Fast JavaScript runtime and package manager
- ⚛️ **React 19** - UI framework with Vite
- ⚡ **Vite** - Build tool and dev server for the frontend
- 🔥 **Hono** - API app in `api/server.ts` (Vercel Node runtime via `@hono/node-server/vercel`)

### LLM Integration

- 🤖 **Vercel AI SDK (ai)** - Core AI SDK for LLM structured outputs (`generateObject`)
- 🏛️ **@ai-sdk/openai-compatible** - Pair Foundry provider (https://engine.pair.gov.sg/)
- 🛡️ **PromptShield (`@promptshield/core`)** - Detects prompt-injection-like and hidden-character inputs

### Frontend

- 📝 **TipTap** - Rich text editor (StarterKit, placeholder)
- 🎨 **Tailwind CSS** - Utility-first styling via @tailwindcss/vite
- 🎬 **Framer Motion** - Animations and transitions
- 🐻 **Zustand** - Client state (view step, content, analysis)
- 📊 **TanStack React Query** - Server state and AI request handling
- 🛣️ **React Router** - Client-side routing (home, terms, privacy, geo troubleshooting)
- 🔔 **Sileo** - Toast notifications
- 🎯 **Lucide React** - Icon set
- 🪝 **usehooks-ts** - TypeScript-first React hooks

### API & Infrastructure

- 🚦 **hono-rate-limiter** - Per-IP and global rate limiting
- 📦 **@hono-rate-limiter/redis** - Redis-backed store via Upstash
- ☁️ **Vercel** - Node runtime + deployment (routing, security headers)

### Utilities

- ✅ **Zod** - Runtime validation for API requests and env
- 🧹 **sanitize-html** - HTML sanitization for editor and display
- 🔤 **entities** - HTML entity encoding/decoding
- 📎 **tailwind-merge** - Merge Tailwind classes in components

### Development Tools

- 🔎 **oxlint** - Fast Rust-based linter for JavaScript and TypeScript
- 🎨 **oxfmt** - Rust-based code formatter
- 🧪 **Bun Test** - Native test runner built into Bun
- 📐 **tsgo** - TypeScript type checking (app + API), via @typescript/native-preview
- 📚 **Storybook** - UI development and documentation
- 🎭 **Chromatic** - Visual tests and review for Storybook builds

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) installed
- Pair Foundry API key (for AI improvement) — [engine.pair.gov.sg](https://engine.pair.gov.sg/)

### Setup

1. Install dependencies:

   ```bash
   bun install
   ```

2. Create a `.env` file (see [.env.example](.env.example)):

   ```bash
   cp .env.example .env
   ```

   Configure:
   - **`NODEJS_HELPERS=0`** — Required for local `vercel dev` so the API can read request bodies.
   - **`PAIR_FOUNDRY_API_KEY`** — Pair Foundry API key ([engine.pair.gov.sg](https://engine.pair.gov.sg/))

   **Required:** **`KV_REST_API_URL`** and **`KV_REST_API_TOKEN`** (Upstash Redis for rate limiting). Create a database at [Upstash](https://upstash.com/) and use the REST API URL and token from the console.

3. Start the development server:

   ```bash
   bun run start
   ```

   This runs `vercel dev` which starts both the frontend and API functions locally.

### Alternative: Frontend Only

If you only want to run the frontend without the API (faster startup):

```bash
bun run dev
```

## Project Structure

```
speakeasy/
├── .storybook/                # Storybook config (main, preview, Chromatic modes)
├── api/
│   └── server.ts              # Hono API (health, rate limits, POST /generate-improved + SG check)
├── src/
│   ├── components/            # React UI (*.stories.tsx for Storybook where present)
│   ├── constants/             # App constants (e.g. demo content)
│   ├── hooks/                 # useBaseEditor, useGenerateImproved
│   ├── lib/                   # Shared code (frontend & API)
│   │   ├── pairFoundry.ts     # AI service (Pair Foundry via @ai-sdk/openai-compatible)
│   │   ├── generateImproved.ts # Prompts + schema for improved-text generation
│   │   ├── changeTypes.ts     # Change-type enums and labels (changesMade)
│   │   ├── env.ts             # Env validation (Pair Foundry / Upstash)
│   │   ├── geoForbiddenResponseHeaders.ts # Header names for geo 403 (API + useGenerateImproved)
│   │   ├── cors.ts            # Allowed origins
│   │   ├── getClientIp.ts     # Client IP from trusted headers (rate limiting)
│   │   ├── redis.ts           # Upstash Redis client (rate limiting)
│   │   ├── gradeLevel.ts     # Readability calculations
│   │   ├── editorBlockFormat.ts # Editor block-formatting rules
│   │   ├── htmlUtils.ts       # HTML/plain text helpers
│   │   ├── apiErrors.ts       # API errors: GeoAccessApiError, handleApiError (Sileo toasts)
│   │   ├── isoAlpha2.ts       # ISO alpha-2 shape (regex) for country query + geo header value
│   │   ├── guardrailRunner.ts  # Concurrent guardrail + abort handling
│   │   ├── inputGuardrail.ts   # LLM classifier for unsafe/prompt-injection content
│   │   ├── promptInjectionBlocklist.ts # Phrase/pattern-based prompt injection detection
│   │   ├── sanitizeHtmlConfig.ts # Sanitizer options for safe rendering/analysis
│   │   ├── cn.ts              # className utility (tailwind-merge)
│   │   ├── lazyWithPreload.ts # Lazy loading + preload helpers
│   │   └── types.ts           # Shared types
│   ├── pages/                 # Legal + help (terms-of-use, privacy-policy, geo-access-help)
│   ├── stores/                # Zustand app state (view step, content, etc.)
│   ├── styles/                # Global CSS
│   ├── utils/                 # Frontend text analysis
│   │   ├── textAnalysis.ts    # Readability + jargon/acronym detection
│   │   ├── jargon.ts
│   │   ├── acronyms.ts
│   │   └── allWhitelistedWords.ts
│   ├── views/                 # HomeView, DefaultView, AnalyzedView, ImprovedView
│   ├── index.css
│   └── main.tsx               # App entry, router, lazy routes
├── vite.config.ts             # Vite + env-validation plugin
├── tsconfig.json              # TypeScript (API)
├── tsconfig.app.json          # TypeScript (frontend)
├── .env.example               # Env template (Pair Foundry / KV)
├── .github/workflows/
│   └── chromatic.yml          # CI: Storybook build → Chromatic (on PR + push to main)
└── vercel.json                # Rewrites, security headers
```

## API Endpoints

### POST /api/generate-improved

Generates an improved version of text with simplified language.

The backend derives readability metrics from the input and uses a fixed target level (Secondary 1-2, ages 13-14). Inputs are also screened for prompt-injection / unsafe content.

**Headers:**

- `Content-Type: application/json`

**Request:**

```json
{
  "htmlText": "HTML or plain text content to improve"
}
```

- `htmlText` is required (min length 10 characters after trimming, max 50,000 characters).
- The request body is limited to 100KB (defense against abuse).

**Response:**

```json
{
  "improvedText": "Simplified HTML content",
  "changesMade": ["simpler_words", "acronyms_expanded"],
  "replacements": [
    {
      "type": "jargon",
      "original": "utilise",
      "replacement": "use"
    }
  ]
}
```

- `achievedGradeLevel` is computed by the client from the returned `improvedText`.
- `changesMade` is an array of change-type codes; see `src/lib/changeTypes.ts` for allowed values.
- `replacements` lists jargon and acronym substitutions (`type`, `original`, `replacement`).

**Security & validation notes:**

- POST requests must be JSON (`Content-Type` must include `application/json`), otherwise the API returns `415`.
- In production, an allowed `Origin` header is required; otherwise the API returns `403` (validated by `src/lib/cors.ts`).
- Prompt-injection-like inputs are rejected with `400` (blocklist/pattern checks + PromptShield + an LLM guardrail classifier).

**Rate limiting (Upstash Redis):**

- Per IP: 10/min, 100/hour, 200/day (client IP from trusted headers: `x-real-ip` or last entry in `x-forwarded-for`, to prevent spoofing)
- Global: 30/min, 500/hour, 1,000/day

May return `429` when limits are exceeded, with `RateLimit-*` headers (IETF draft-6).

**Geo (Singapore):** If the request is classified as outside Singapore (`x-vercel-ip-country` on Vercel), the API responds with **`403`**: JSON body **`{ "error": "…" }`** only, plus response headers **`x-speakeasy-geo-troubleshoot-path`** (`/geo-access-help`) and optional **`x-speakeasy-geo-detected-country`** (alpha-2). The client reads those headers for the troubleshooting link and query param; it still parses JSON once for the message (normal for `fetch`).

The help page (`?country=`) and header values are sanitized with **`coerceOptionalIsoAlpha2`** in `isoAlpha2.ts` (two ASCII letters, ISO alpha-2 shape).

### GET /api/health

Health check. Returns:

```json
{ "status": "ok", "timestamp": "..." }
```

## Scripts

| Command                   | Description                                                     |
| ------------------------- | --------------------------------------------------------------- |
| `bun run start`           | Start development server (frontend + API)                       |
| `bun run dev`             | Start frontend only (faster)                                    |
| `bun run build`           | Build for production                                            |
| `bun run lint`            | Run linter (oxlint)                                             |
| `bun run lint:fix`        | Lint and fix where possible                                     |
| `bun run format`          | Check formatting (oxfmt)                                        |
| `bun run format:fix`      | Format code                                                     |
| `bun run typecheck`       | TypeScript type checking                                        |
| `bun run test`            | Run tests                                                       |
| `bun run storybook`       | Storybook dev server (port 6006)                                |
| `bun run build-storybook` | Static Storybook build → `storybook-static/`                    |
| `bun run chromatic`       | Upload Storybook to Chromatic (needs `CHROMATIC_PROJECT_TOKEN`) |

## Deployment

The project is configured for deployment on Vercel:

1. Connect your repository to Vercel
2. Add environment variables in the Vercel Dashboard:
   - **Required:** `KV_REST_API_URL` and `KV_REST_API_TOKEN` (Upstash Redis for rate limiting)
   - **`PAIR_FOUNDRY_API_KEY`** — Pair Foundry API key ([engine.pair.gov.sg](https://engine.pair.gov.sg/))
3. Deploy

## License

This is an experimental prototype for OGP's 2026 [Hack for Public Good](https://www.hack.gov.sg).
