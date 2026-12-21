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
- 🌐 **Vercel AI Gateway** - Unified model access ([docs](https://vercel.com/docs/ai-gateway))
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

- ✅ **Effect** - Schema validation, typed errors, and the generate-improved pipeline ([effect.website](https://effect.website))
- 🧹 **sanitize-html** - HTML sanitization for editor and display
- 🔤 **entities** - HTML entity encoding/decoding
- 📎 **tailwind-merge** - Merge Tailwind classes in components

### Development Tools

- 🔎 **bun lint** + [**Ultracite**](https://www.ultracite.ai/) presets (core, React, type-aware, react-doctor, anti-slop) via `oxlint.config.mts`
- 🛠️ **@effect/tsgo** — Effect language service and `effect-tsgo diagnostics` ([Devtools](https://effect.website/docs/v4/getting-started/devtools))
- 🎨 **bun fmt** - Formatter (`oxfmt.config.mts`)
- 🧪 **Bun Test** - Native test runner built into Bun
- 🧬 **[StrykerJS](https://stryker-mutator.io/)** - Mutation testing (`stryker.config.mjs`)
- 📐 **bun check** - Native TypeScript type checking (app + API)
- 📊 **[FTA](https://ftaproject.dev/)** - Maintainability scores (`fta.json`, cap 50 for non-test files)
- 🔍 **[TLA-ts](https://github.com/aidenybai/tla-ts)** - Model-check TypeScript (`tla`)
- 📚 **Storybook** - UI development and documentation
- 🎭 **Chromatic** - Visual tests and review for Storybook builds

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) 1.5.0+ (see `.bun-version`)
- Node.js 26 (needed to run the `tla` CLI; see `.node-version`)
- Vercel AI Gateway API key (for AI improvement) — [AI Gateway](https://vercel.com/docs/ai-gateway)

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
   - **`AI_GATEWAY_API_KEY`** — Vercel AI Gateway API key ([AI Gateway](https://vercel.com/docs/ai-gateway))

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
│   ├── server.ts              # Hono API (health, rate limits, POST /generate-improved + SG check)
│   └── tsconfig.json          # TypeScript (API)
├── src/
│   ├── components/            # React UI (*.stories.tsx for Storybook where present)
│   ├── constants/             # App constants (e.g. demo content)
│   ├── hooks/                 # useBaseEditor, useGenerateImproved, useActor
│   ├── lib/                   # Shared code (frontend & API)
│   │   ├── aiGateway.ts       # AI service (Vercel AI Gateway)
│   │   ├── generateImproved.ts # Prompts + schema for improved-text generation
│   │   ├── changeTypes.ts     # Change-type enums and labels (changesMade)
│   │   ├── env.ts             # Env validation (AI Gateway / Upstash)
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
├── tsconfig.json              # TypeScript (frontend)
├── .env.example               # Env template (AI Gateway / KV)
├── .github/workflows/
│   ├── ci.yml                 # Format, lint, typecheck, FTA, TLA-ts, test, mutation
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

**Geo (Singapore):** If the request is classified as outside Singapore (`x-vercel-ip-country` on Vercel), the API responds with **`403`**: JSON body **`{ "error": "…" }`** and header **`x-speakeasy-geo-troubleshoot-path`** set to **`/geo-access-help?country=XX`** (or `/geo-access-help` if no country code). The client uses that path for navigation and still parses JSON once for the message.

### GET /api/health

Health check. Returns:

```json
{ "status": "ok", "timestamp": "..." }
```

## Scripts

| Command | Description |
| --- | --- |
| `bun run start` | Start development server (frontend + API) |
| `bun run dev` | Start frontend only (faster) |
| `bun run build` | Build for production |
| `bun run lint` | Run linter (`bun lint` + Ultracite presets + Effect diagnostics) |
| `bun run lint:fix` | Lint and auto-fix where possible |
| `bun run format` | Check formatting (`bun fmt --check`) |
| `bun run format:fix` | Format code (`bun fmt`) |
| `bun run typecheck` | TypeScript type checking (`bun check` for the app and API) |
| `bun run fta` | FTA scores; fails if any non-test file is above 50 |
| `bun run test` | Run tests |
| `bun run test:mutation` | Mutation testing with StrykerJS (fails below 80% on any file) |
| `bun run tla` | Model-check every `*.tla.ts` model; fails on a skip, a vacuous search, or a violation |
| `bun run storybook` | Storybook dev server (port 6006) |
| `bun run build-storybook` | Static Storybook build → `storybook-static/` |
| `bun run chromatic` | Upload Storybook to Chromatic (needs `CHROMATIC_PROJECT_TOKEN`) |

### TLA-ts

[TLA-ts](https://github.com/aidenybai/tla-ts) transpiles TypeScript to TLA+ and model-checks it. React, XState, Effect, and Hono modules are not checkable as-is. A model is worth adding only when all three hold:

1. The app calls the same function the model imports.
2. An invariant can fail. An invariant that restates the function, or an action that refuses to record a failing step, does not count.
3. The search stays finite, and `scripts/check-tla.ts` rejects a run with 0 distinct states.

When the live machine cannot call the function, an exhaustive conformance test walks both. A one-path test is not enough. A predicate small enough for a unit test, such as `actorAcceptsEvents`, stays a unit test.

| Model | The app calls | What a pass means |
| --- | --- | --- |
| `src/lib/uiMachine.tla.ts` | `uiTransitions.ts`, which builds the XState machines | Presence, dialog, and copy stay on their charts; a dialog never unmounts after the first open |
| `src/stores/appMachine.tla.ts` | `appScreenProtocol.ts`, which supplies the machine's screen targets and guards | Analysis needs a draft, generate records the submitted draft, leave drops a late settle |
| `src/lib/guardrailRunner.tla.ts` | `combineGuardrailOutcome` in `guardrailRunner.ts` | An unsafe verdict blocks even if the rewrite already finished; allow only a safe finished rewrite |
| `api/generateImproved.tla.ts` | `geoRejected`, `contentTypeRejected`, and `bodySizeRejected`, which the middleware calls | Those rejects leave every counter at zero; a per-IP reject never touches a global window |

`appScreenProtocol.machine.test.ts` replays every event from every reachable screen on both the protocol and `appMachine`. The rate-limit model uses `MODEL_LIMITS` so the search stays finite. Production limits stay in `contentLimits.ts`. Counter steps call `tokenAllowed`, and `rateLimiters.test.ts` checks that each limiter rejects exactly when `tokenAllowed` rejects the hit. Draft text is `empty` or `present` because `hasDraftText` imports `sanitize-html`.

```bash
bun run tla
bun run tla -- src/lib/uiMachine.tla.ts
```

`scripts/check-tla.ts` runs `tla` on Node 26 with `-noGenerateSpecTE`. It fails when no models exist, when `tla` skips an export, when a search finds 0 distinct states, or when a run does not print `Model checking completed. No error has been found.` CI runs the same command as its own job. An invariant failure prints the state trace and exits 12.

### Mutation testing

[StrykerJS](https://stryker-mutator.io/) changes small bits of code (for example `>` to `>=`, or a condition to `true`) and reruns `bun test`. A mutant that no test catches has "survived", which points to a gap in the tests.

```bash
bun run test:mutation
```

It mutates all of `api/` and `src/` except what `EXCLUDE` in `stryker.config.mjs` lists: UI (components, views, pages), word-list data, and modules that have no tests yet. New modules are mutation-tested automatically. Before you remove a file from `EXCLUDE`, give it tests that reach 80%. CI fails if any file scores below 80% (`scripts/check-mutation-scores.ts` checks each file). The HTML report is written to `reports/mutation/mutation.html` and uploaded as a CI artifact.

CI runs the job in 3 parallel shards (`STRYKER_SHARD=0|1|2`, defined in `stryker.config.mjs`). To run one shard locally:

```bash
STRYKER_SHARD=1 bun run test:mutation
```

### FTA

[FTA](https://ftaproject.dev/) scores TypeScript and JavaScript files for maintainability. `fta.json` caps every non-test file at 50 and leaves `*.test.{ts,tsx}` and `*.tla.ts` out of the check. CI runs `bun run fta` as its own job.

```bash
bun run fta
```

If a surviving mutant cannot change behaviour (an equivalent mutant), suppress it with `// Stryker disable next-line <Mutator>: <reason>` rather than lowering the threshold.

## Deployment

The project is configured for deployment on Vercel:

1. Connect your repository to Vercel
2. Add environment variables in the Vercel Dashboard:
   - **Required:** `KV_REST_API_URL` and `KV_REST_API_TOKEN` (Upstash Redis for rate limiting)
   - **`AI_GATEWAY_API_KEY`** — Vercel AI Gateway API key ([AI Gateway](https://vercel.com/docs/ai-gateway))
3. Deploy

## License

This is an experimental prototype for OGP's 2026 [Hack for Public Good](https://www.hack.gov.sg).
