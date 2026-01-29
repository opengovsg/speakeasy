# SpeakEasy - Readability Assistant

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
- **AI**: Vercel AI SDK with OpenAI (GPT-4o-mini)
- **Runtime**: Bun

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) installed
- OpenAI API key

### Setup

1. Install dependencies:

   ```bash
   bun install
   ```

2. Create a `.env` file with your OpenAI API key:

   ```bash
   cp .env.example .env
   # Edit .env and add your API key
   ```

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
├── api/                      # Vercel serverless functions (Edge Runtime)
│   └── generate-improved.ts  # AI text improvement endpoint
├── lib/                      # Shared backend utilities (used by API)
│   ├── openai.ts            # AI service (Vercel AI SDK)
│   ├── gradeLevel.ts        # Grade level calculations
│   └── types.ts             # Shared types
├── src/
│   ├── components/           # React components
│   ├── hooks/                # Custom React hooks
│   ├── lib/                  # Frontend utilities
│   │   ├── gradeLevel.ts    # Readability calculations
│   │   └── types.ts         # Frontend types
│   └── App.tsx              # Main application
├── tsconfig.json            # TypeScript config for API/lib (ts-node compatible)
├── tsconfig.app.json        # TypeScript config for frontend (Vite)
├── .env.example             # Environment variables template
└── vercel.json              # Vercel configuration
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
    "jargonWords": ["utilise", "facilitate"],
    "acronyms": [{ "acronym": "CPF" }]
  },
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
  "achievedGradeLevel": 7.2
}
```

## Scripts

| Command             | Description                               |
| ------------------- | ----------------------------------------- |
| `bun run start`     | Start development server (frontend + API) |
| `bun run dev`       | Start frontend only (faster)              |
| `bun run build`     | Build for production                      |
| `bun run lint`      | Run linter                                |
| `bun run typecheck` | Run TypeScript type checking              |
| `bun run test`      | Run tests                                 |

## Deployment

The project is configured for deployment on Vercel:

1. Connect your repository to Vercel
2. Add `OPENAI_API_KEY` to Environment Variables in Vercel Dashboard
3. Deploy

## License

This is an experimental prototype for OGP's 2026 [Hack for Public Good](https://www.hack.gov.sg).
