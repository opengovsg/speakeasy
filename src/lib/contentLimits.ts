/**
 * Caps for POST /api/generate-improved.
 * The guardrail truncates to `maxChars` so a payload cannot sit past the window the API accepts.
 */
export const CONTENT_LIMITS = {
  maxBodyBytes: 100_000,
  maxChars: 50_000,
  minChars: 10,
} as const;

/** hono-rate-limiter counts. Per-IP limiters must run before global ones (the store increments first). */
export const RATE_LIMITS = {
  global: { perDay: 1000, perHour: 500, perMinute: 30 },
  perIp: { perDay: 200, perHour: 100, perMinute: 10 },
} as const;

export const RATE_LIMIT_WINDOW_MS = {
  day: 24 * 60 * 60 * 1000,
  hour: 60 * 60 * 1000,
  minute: 60 * 1000,
} as const;
