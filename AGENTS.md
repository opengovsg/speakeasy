# SpeakEasy

React 19 + Vite + Hono in `api/server.ts`. This is not a Next.js app. `forwardRef` and `useContext` are lint errors; `ref` is a prop and context is read with `use()`.

Open the helper named here before inventing a parallel one:

- Readability target: `TARGET_READING_EASE_MIN` (60) and `TARGET_AVG_WORDS_PER_SENTENCE` (15) in `src/lib/generateImproved.ts`. Long sentences: `LONG_SENTENCE_WORD_THRESHOLD` in `src/utils/textAnalysis.ts`.
- Change codes: `CHANGE_TYPE_VALUES` in `src/lib/changeTypes.ts`. Do not add `achievedGradeLevel` to the API response; the client computes it from `improvedText`.
- Caps: `CONTENT_LIMITS` and `RATE_LIMITS` in `src/lib/contentLimits.ts`. Guardrail truncation uses `CONTENT_LIMITS.maxChars`.
- Client IP: `getClientIpFromHeaders` uses `x-real-ip`, otherwise the last hop of `x-forwarded-for`. The first hop is client-spoofable.
- Geo block: `countryFromVercelHeader` reads only `x-vercel-ip-country`. The 403 path is `GEO_403_TROUBLESHOOT_PATH_HEADER` (`x-speakeasy-geo-troubleshoot-path`). Unknown country is allowed (local dev).
- Injection checks run on raw `htmlText`, in order: `containsBlocklistedPhrase`, `containsInjectionPattern`, PromptShield `scan`, then `runWithGuardrail`.
- In `api/server.ts`, run per-IP rate limiters before global ones. `hono-rate-limiter` increments the store before it checks the limit.
