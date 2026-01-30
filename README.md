# SpeakEasy

A text readability analysis tool that helps make government and public communications more accessible. Analyzes text using Flesch-Kincaid readability formulas and provides AI-powered suggestions for improvement.

## Features

- **Readability Analysis**: Calculates reading level, grade level, and reading ease scores
- **Jargon Detection**: Identifies complex words and technical terms
- **Acronym Detection**: Finds acronyms that may need explanation
- **Long Sentence Detection**: Highlights sentences with 20+ words
- **AI-Powered Improvement**: Generates simplified versions of text using OpenAI

## Tech Stack

- **Frontend**: React 18, Vite, TailwindCSS, TipTap (rich text editor)
- **Backend**: Vercel Serverless Functions, Hono
- **AI**: Vercel AI SDK with OpenAI (GPT-4o-mini); supports direct API or Vercel AI Gateway
- **Rate limiting**: hono-rate-limiter with Upstash Redis (production) or in-memory (dev)
- **Runtime**: Bun

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) installed
- OpenAI API key **or** Vercel AI Gateway API key (for AI improvement)

### Setup

1. Install dependencies:

   ```bash
   bun install
   ```

2. Create a `.env` file (see [.env.example](.env.example)):

   ```bash
   cp .env.example .env
   ```

   Configure at least one of:
   - **`OPENAI_API_KEY`** — OpenAI API key ([platform.openai.com](https://platform.openai.com/api-keys))
   - **`AI_GATEWAY_API_KEY`** — Vercel AI Gateway key (when using the gateway)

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
│   ├── hooks/                 # useBaseEditor, useGenerateImproved
│   ├── lib/                   # Shared code (frontend & API)
│   │   ├── openai.ts          # AI service (Vercel AI SDK, gateway-aware)
│   │   ├── env.ts             # Env validation (OpenAI / AI Gateway / Upstash)
│   │   ├── cors.ts            # Allowed origins
│   │   ├── gradeLevel.ts      # Readability calculations
│   │   ├── htmlUtils.ts       # HTML/plain text helpers
│   │   ├── allowedHtmlTags.ts # Sanitization allowlist
│   │   ├── apiErrors.ts       # API error handling
│   │   └── types.ts           # Shared types
│   ├── utils/                 # Frontend text analysis
│   │   ├── textAnalysis.ts    # Readability + jargon/acronym detection
│   │   ├── jargon.ts
│   │   ├── acronyms.ts
│   │   └── allWhitelistedWords.ts
│   ├── App.tsx
│   └── main.tsx
├── vite.config.ts            # Vite + env-validation plugin
├── tsconfig.json              # TypeScript (API)
├── tsconfig.app.json          # TypeScript (frontend)
├── .env.example               # Env template (OPENAI / AI Gateway / KV)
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
   - **Option A (direct OpenAI):** `OPENAI_API_KEY` — your OpenAI API key
   - **Option B (Vercel AI Gateway):** `AI_GATEWAY_API_KEY` — create a key at [Vercel AI Gateway](https://vercel.com/d?to=/~/ai-gateway/api-keys)
   - **Required for production:** `KV_REST_API_URL` and `KV_REST_API_TOKEN` (Upstash Redis for rate limiting)
3. Deploy

## License

This is an experimental prototype for OGP's 2026 [Hack for Public Good](https://www.hack.gov.sg).
