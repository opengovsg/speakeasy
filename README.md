# SpeakEasy

A text readability analysis tool that helps make government and public communications more accessible. Paste or type content, run a readability analysis (Flesch-Kincaid), then generate a simplified version with optional target grade level.

## Features

- **Readability Analysis**: Calculates reading level, grade level, and reading ease scores
- **Jargon Detection**: Identifies technical terms
- **Acronym Detection**: Finds acronyms that may need explanation
- **Long Sentence Detection**: Highlights sentences with 20+ words
- **AI-Powered Improvement**: Generates simplified versions of text using Pair Foundry (https://engine.pair.gov.sg/)

## Tech Stack

SpeakEasy is built with modern TypeScript and leverages the following technologies:

### Core

- 🔷 **TypeScript** - Type-safe development with ES2020 target
- 🚀 **Bun** - Fast JavaScript runtime and package manager
- ⚛️ **React 19** - UI framework with Vite and SWC
- ⚡ **Vite** - Build tool and dev server for the frontend
- 🔥 **Hono** - Lightweight web framework for the API (Vercel Edge Runtime)

### LLM Integration

- 🤖 **Vercel AI SDK (ai)** - Core AI SDK for LLM structured outputs (`generateObject`)
- 🏛️ **@ai-sdk/openai-compatible** - Pair Foundry provider (https://engine.pair.gov.sg/)

### Frontend

- 📝 **TipTap** - Rich text editor (StarterKit, placeholder)
- 🎨 **Tailwind CSS** - Utility-first styling via @tailwindcss/vite
- 🎬 **Framer Motion** - Animations and transitions
- 🐻 **Zustand** - Client state (view step, content, analysis)
- 📊 **TanStack React Query** - Server state and AI request handling
- 🛣️ **React Router** - Client-side routing (home, terms, privacy)
- 🔔 **Sileo** - Toast notifications
- 🎯 **Lucide React** - Icon set
- 🪝 **usehooks-ts** - TypeScript-first React hooks

### API & Infrastructure

- 🚦 **hono-rate-limiter** - Per-IP and global rate limiting
- 📦 **@hono-rate-limiter/redis** - Redis-backed store via Upstash
- ☁️ **Vercel** - Serverless API routes and deployment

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
├── api/
│   └── generate-improved.ts   # AI text improvement endpoint (Hono, Edge Runtime)
├── src/
│   ├── components/            # React UI (editor, modals, viewer, footer, banner, etc.)
│   ├── constants/             # Target level and grade mapping
│   ├── hooks/                 # useBaseEditor, useGenerateImproved
│   ├── lib/                   # Shared code (frontend & API)
│   │   ├── pairFoundry.ts     # AI service (Pair Foundry via @ai-sdk/openai-compatible)
│   │   ├── generateImproved.ts # Prompts + schema for improved-text generation
│   │   ├── changeTypes.ts     # Change-type enums and labels (changesMade)
│   │   ├── env.ts             # Env validation (Pair Foundry / Upstash)
│   │   ├── cors.ts            # Allowed origins
│   │   ├── redis.ts           # Upstash Redis client (rate limiting)
│   │   ├── gradeLevel.ts     # Readability calculations
│   │   ├── htmlUtils.ts       # HTML/plain text helpers
│   │   ├── apiErrors.ts       # API error handling
│   │   ├── schemas.ts         # Zod schemas for API requests
│   │   ├── cn.ts              # className utility (tailwind-merge)
│   │   ├── lazyWithPreload.ts # Lazy loading + preload helpers
│   │   └── types.ts           # Shared types
│   ├── pages/                 # Legal and static pages (terms-of-use, privacy-policy)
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
└── vercel.json                # Rewrites, security headers
```

## API Endpoints

### POST /api/generate-improved

Generates an improved version of text with simplified language.

**Request:**

```json
{
  "text": "Plain text content",
  "htmlText": "HTML content",
  "metrics": {
    "readingEaseScore": 45,
    "avgWordsPerSentence": 22,
    "avgSyllablesPerWord": 1.8,
    "jargonCount": 2,
    "jargonPercentage": 5,
    "jargonWords": ["utilise", "facilitate"],
    "acronyms": [{ "acronym": "CPF" }]
  },
  "readingLevel": "Grade 10",
  "educationLevel": "Secondary",
  "targetGradeLevel": 8
}
```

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
  ],
  "achievedGradeLevel": 7.2
}
```

- `achievedGradeLevel` is computed by the client from the returned text.
- `changesMade` is an array of change-type codes; see `src/lib/changeTypes.ts` for allowed values.
- `replacements` list jargon/acronym substitutions (`type`, `original`, `replacement` only).

The API is rate-limited (per-IP and global, per minute and per hour) using Upstash Redis.

## Scripts

| Command              | Description                               |
| -------------------- | ----------------------------------------- |
| `bun run start`      | Start development server (frontend + API) |
| `bun run dev`        | Start frontend only (faster)              |
| `bun run build`      | Build for production                      |
| `bun run lint`       | Run linter (oxlint)                       |
| `bun run lint:fix`   | Lint and fix where possible               |
| `bun run format`     | Check formatting (oxfmt)                  |
| `bun run format:fix` | Format code                               |
| `bun run typecheck`  | TypeScript type checking                  |
| `bun run test`       | Run tests                                 |

## Deployment

The project is configured for deployment on Vercel:

1. Connect your repository to Vercel
2. Add environment variables in the Vercel Dashboard:
   - **Required:** `KV_REST_API_URL` and `KV_REST_API_TOKEN` (Upstash Redis for rate limiting)
   - **`PAIR_FOUNDRY_API_KEY`** — Pair Foundry API key ([engine.pair.gov.sg](https://engine.pair.gov.sg/))
3. Deploy

## License

This is an experimental prototype for OGP's 2026 [Hack for Public Good](https://www.hack.gov.sg).
