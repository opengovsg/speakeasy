# SpeakEasy

A text readability analysis tool that helps make government and public communications more accessible. Paste or type content, run a readability analysis (Flesch-Kincaid), then generate a simplified version with optional target grade level.

## Features

- **Readability Analysis**: Calculates reading level, grade level, and reading ease scores
- **Jargon Detection**: Identifies complex words and technical terms
- **Acronym Detection**: Finds acronyms that may need explanation
- **Long Sentence Detection**: Highlights sentences with 20+ words
- **AI-Powered Improvement**: Generates simplified versions of text using Pair Foundry (https://engine.pair.gov.sg/)

## Tech Stack

SpeakEasy is built with modern TypeScript and leverages the following technologies:

### Core

- 🔷 **TypeScript** - Type-safe development with ES2020 target
- 🚀 **Bun** - Fast JavaScript runtime and package manager
- ⚛️ **React 18** - UI framework with Vite and SWC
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
- 📐 **diff** - Text diffing for improved-version comparison
- 🔤 **entities** - HTML entity encoding/decoding
- 📎 **tailwind-merge** - Merge Tailwind classes in components

### Development Tools

- 🔎 **oxlint** - Fast Rust-based linter for JavaScript and TypeScript
- 🎨 **oxfmt** - Rust-based code formatter
- 🧪 **Bun Test** - Native test runner built into Bun
- 📐 **tsgo** - TypeScript type checking (app + API)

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

   For production or to test rate limiting locally, add **`KV_REST_API_URL`** and **`KV_REST_API_TOKEN`** (Upstash Redis). Optional for local dev (in-memory store is used when unset).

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
│   ├── components/            # React UI (editor, analysis viewer, modals, etc.)
│   ├── constants/             # Demo content, target audience options
│   ├── hooks/                 # useBaseEditor, useGenerateImproved
│   ├── lib/                   # Shared code (frontend & API)
│   │   ├── openai.ts          # AI service (Pair Foundry via @ai-sdk/openai-compatible)
│   │   ├── env.ts             # Env validation (Pair Foundry / Upstash)
│   │   ├── cors.ts            # Allowed origins
│   │   ├── gradeLevel.ts      # Readability calculations
│   │   ├── htmlUtils.ts       # HTML/plain text helpers
│   │   ├── apiErrors.ts       # API error handling
│   │   ├── cn.ts              # className utility (tailwind-merge)
│   │   └── types.ts           # Shared types
│   ├── stores/                # Zustand app state (view step, content, etc.)
│   ├── styles/                # Global CSS
│   ├── utils/                 # Frontend text analysis
│   │   ├── textAnalysis.ts    # Readability + jargon/acronym detection
│   │   ├── jargon.ts
│   │   ├── acronyms.ts
│   │   └── allWhitelistedWords.ts
│   ├── views/                 # DefaultView, AnalyzedView, ImprovedView
│   ├── App.tsx
│   └── main.tsx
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
  "changesMade": ["Replaced 'utilise' with 'use'"],
  "criticalChanges": [],
  "replacements": [
    {
      "type": "jargon",
      "original": "utilise",
      "replacement": "use"
    }
  ],
  "achievedGradeLevel": 7.2,
  "simplificationNote": "Optional note from the model"
}
```

The API is rate-limited (per-IP and global, per minute and per hour). In production it uses Upstash Redis; locally it uses an in-memory store when KV is not set.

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
   - **`PAIR_FOUNDRY_API_KEY`** — Pair Foundry API key ([engine.pair.gov.sg](https://engine.pair.gov.sg/))
   - **Required for production:** `KV_REST_API_URL` and `KV_REST_API_TOKEN` (Upstash Redis for rate limiting)
3. Deploy

## License

This is an experimental prototype for OGP's 2026 [Hack for Public Good](https://www.hack.gov.sg).
