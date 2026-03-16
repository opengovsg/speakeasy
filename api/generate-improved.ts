import { scan } from "@promptshield/core";
import { Hono, type Context } from "hono";
import { rateLimiter } from "hono-rate-limiter";
import { cors } from "hono/cors";
import { handle } from "hono/vercel";
import { z } from "zod";

import { MIN_WORDS } from "../src/constants/validation";
import { isAllowedOrigin } from "../src/lib/cors";
import { env } from "../src/lib/env";
import { GuardrailBlockedError, runWithGuardrail } from "../src/lib/guardrailRunner";
import { extractPlainText } from "../src/lib/htmlUtils";
import {
  containsBlocklistedPhrase,
  containsInjectionPattern,
} from "../src/lib/promptInjectionBlocklist";
import { createStore } from "../src/lib/redis";
import { getWords } from "../src/utils/getWords";

const MIN_CONTENT_LENGTH = 10;
const MAX_CONTENT_LENGTH = 50_000; // 50KB max text length to prevent abuse
const MAX_BODY_SIZE = 100_000; // 100KB max request body size
const MIN_GRADE_LEVEL = 1;
const MAX_GRADE_LEVEL = 20;

// Zod schema for metrics validation
const metricsSchema = z.object({
  readingEaseScore: z.number(),
  avgWordsPerSentence: z.number(),
  avgSyllablesPerWord: z.number(),
  jargonCount: z.number(),
  jargonPercentage: z.number(),
  jargonWords: z.array(z.string()),
  acronyms: z.array(z.object({ acronym: z.string() })),
});

// Zod schema for request validation
const generateImprovedRequestSchema = z
  .object({
    text: z
      .string()
      .max(MAX_CONTENT_LENGTH, `Text must not exceed ${MAX_CONTENT_LENGTH} characters`),
    htmlText: z
      .string()
      .max(MAX_CONTENT_LENGTH, `HTML text must not exceed ${MAX_CONTENT_LENGTH} characters`),
    metrics: metricsSchema,
    readingLevel: z.string(),
    educationLevel: z.string(),
    targetGradeLevel: z
      .number()
      .int("targetGradeLevel must be an integer")
      .min(MIN_GRADE_LEVEL, `targetGradeLevel must be at least ${MIN_GRADE_LEVEL}`)
      .max(MAX_GRADE_LEVEL, `targetGradeLevel must be at most ${MAX_GRADE_LEVEL}`),
  })
  .refine((data) => data.text || data.htmlText, {
    message: "Either text or htmlText must be provided",
  })
  .refine(
    (data) => {
      const content = data.htmlText ? extractPlainText(data.htmlText) : data.text.trim();
      return content.length > 0;
    },
    { message: "Text content cannot be empty or whitespace-only" },
  )
  .refine(
    (data) => {
      const content = data.htmlText ? extractPlainText(data.htmlText) : data.text.trim();
      return content.length >= MIN_CONTENT_LENGTH;
    },
    { message: `Text content must be at least ${MIN_CONTENT_LENGTH} characters` },
  )
  .refine(
    (data) => {
      const content = data.htmlText ? extractPlainText(data.htmlText) : data.text.trim();
      return getWords(content).length >= MIN_WORDS;
    },
    { message: `Text must contain at least ${MIN_WORDS} words.` },
  );

const app = new Hono().basePath("/api");

// Strictly require origin header for all production requests
// CORS only protects browser clients; non-browser clients (curl, scripts) bypass it entirely
// This middleware blocks non-browser requests to prevent unauthorized API access
app.use("*", async (c, next) => {
  if (env.isProduction) {
    const origin = c.req.header("origin");
    if (!origin) {
      return c.json({ error: "Forbidden: Origin header required" }, 403);
    }
    if (!isAllowedOrigin(origin)) {
      return c.json({ error: "Forbidden: Invalid origin" }, 403);
    }
  }
  await next();
});

// CORS middleware for browser compatibility - sets appropriate response headers
app.use(
  "*",
  cors({
    origin: (origin) => {
      // Origin already validated above in production
      if (!origin) {
        return env.isProduction ? null : "*";
      }
      return isAllowedOrigin(origin) ? origin : null;
    },
    allowMethods: ["POST", "GET", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  }),
);

// =============================================================================
// CSRF Protection Middleware
// =============================================================================

// Require Content-Type: application/json to ensure CORS preflight is triggered
// Simple requests (text/plain, form-urlencoded) bypass preflight and reach the server
// By requiring application/json, browsers must send OPTIONS first which CORS can block
const validateContentType = async (c: Context, next: () => Promise<void>) => {
  const contentType = c.req.header("content-type");

  // Require application/json for POST requests
  if (c.req.method === "POST" && !contentType?.includes("application/json")) {
    return c.json({ error: "Content-Type must be application/json" }, 415);
  }

  await next();
};

// Helper to extract client IP from request
const getClientIp = (c: Context) =>
  c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous";

// =============================================================================
// Per-minute rate limiters (burst protection)
// =============================================================================

// Per-IP rate limiter: 20 requests per minute per IP
const perIpMinuteLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  limit: 20, // max 20 requests per window per IP
  standardHeaders: "draft-6",
  keyGenerator: getClientIp,
  store: createStore("rl:ip:min:"),
});

// Global rate limiter: 30 requests per minute across all IPs (DDoS protection)
// Reduced from 100 to limit financial exposure from unauthenticated API abuse
const globalMinuteLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  limit: 30, // max 30 requests per window total
  standardHeaders: "draft-6",
  keyGenerator: () => "global", // same key for all requests
  store: createStore("rl:global:min:"),
});

// =============================================================================
// Per-hour rate limiters (sustained attack protection)
// =============================================================================

// Per-IP hourly limiter: 100 requests per hour per IP
// Prevents sustained abuse from a single source (~1.67 req/min average)
const perIpHourLimiter = rateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 100, // max 100 requests per hour per IP
  standardHeaders: "draft-6",
  keyGenerator: getClientIp,
  store: createStore("rl:ip:hour:"),
});

// Global hourly limiter: 500 requests per hour across all IPs
// Caps maximum daily API cost exposure (~$360/day at $0.03/request)
const globalHourLimiter = rateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 500, // max 500 requests per hour total
  standardHeaders: "draft-6",
  keyGenerator: () => "global",
  store: createStore("rl:global:hour:"),
});

// Content-Length check middleware to reject oversized requests early
const bodySizeLimiter = async (c: Context, next: () => Promise<void>) => {
  const contentLength = c.req.header("content-length");
  if (contentLength) {
    const size = parseInt(contentLength, 10);
    if (!Number.isNaN(size) && size > MAX_BODY_SIZE) {
      return c.json(
        { error: `Request body too large. Maximum size is ${MAX_BODY_SIZE} bytes.` },
        413,
      );
    }
  }
  await next();
};

// Apply CSRF protection and rate limiters in order:
// 1. Content-Type validation (reject non-JSON requests)
// 2. Hourly limits, then per-minute limits (burst protection)
// 3. Body size limiter
// Note: Origin validation is handled globally before CORS middleware
app.use(
  "/generate-improved",
  validateContentType,
  globalHourLimiter,
  globalMinuteLimiter,
  perIpHourLimiter,
  perIpMinuteLimiter,
  bodySizeLimiter,
);

app.post("/generate-improved", async (c) => {
  try {
    // Read raw body text first to validate actual size (defense against spoofed Content-Length)
    const rawText = await c.req.text();
    const bodySize = new TextEncoder().encode(rawText).length;
    if (bodySize > MAX_BODY_SIZE) {
      return c.json(
        { error: `Request body too large. Maximum size is ${MAX_BODY_SIZE} bytes.` },
        413,
      );
    }

    // Parse JSON from validated text
    let rawBody: unknown;
    try {
      rawBody = JSON.parse(rawText);
    } catch {
      return c.json({ error: "Invalid JSON" }, 400);
    }

    // Validate request body with Zod
    const parseResult = generateImprovedRequestSchema.safeParse(rawBody);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      return c.json({ error: firstIssue?.message ?? "Invalid request" }, 400);
    }

    const body = parseResult.data;
    const plainText = body.htmlText ? extractPlainText(body.htmlText) : body.text.trim();

    // Reject obvious prompt-injection phrases
    if (containsBlocklistedPhrase(plainText)) {
      return c.json(
        {
          error: "Your text contains phrasing we can't process. Please rephrase and try again.",
        },
        400,
      );
    }

    // Reject structural injection (e.g. breaking out of <user_text> wrapper)
    if (containsInjectionPattern(plainText)) {
      return c.json(
        {
          error: "Your text contains formatting we can't process. Please rephrase and try again.",
        },
        400,
      );
    }

    // PromptShield – reject content with invisible chars, BIDI, homoglyphs, etc.
    const shieldResult = scan(plainText, { stopOnFirstThreat: true });
    if (!shieldResult.isClean) {
      return c.json(
        {
          error:
            "Your text contains characters we can't process. Please paste plain text only and remove any special or hidden characters, then try again.",
        },
        400,
      );
    }

    try {
      const result = await runWithGuardrail(body, plainText);
      return c.json(result);
    } catch (err) {
      if (err instanceof GuardrailBlockedError) {
        return c.json(
          {
            error:
              "Your text appears to contain instructions we can't process. Please submit only the content you want simplified.",
          },
          400,
        );
      }
      throw err;
    }
  } catch (error) {
    // Log detailed error server-side for debugging (never expose to client)
    console.error("Error generating improved version:", error);

    return c.json(
      {
        error: "Failed to generate improved version. Please try again later.",
      },
      500,
    );
  }
});

// Health check endpoint
app.get("/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

export const config = {
  runtime: "edge",
};

export default handle(app);
