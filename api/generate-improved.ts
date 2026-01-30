import { Hono, type Context } from "hono";
import { handle } from "hono/vercel";
import { cors } from "hono/cors";
import { rateLimiter, type Store } from "hono-rate-limiter";
import { RedisStore } from "@hono-rate-limiter/redis";
import { Redis } from "@upstash/redis";
import { z } from "zod";
import { generateImprovedText } from "../src/lib/openai";
import { calculateGradeLevel } from "../src/lib/gradeLevel";
import { isAllowedOrigin } from "../src/lib/cors";
import { env } from "../src/lib/env";
import { extractPlainText } from "../src/lib/htmlUtils";
import type { GenerateImprovedResponse } from "../src/lib/types";
import { ALLOWED_HTML_TAGS } from "../src/lib/allowedHtmlTags";
import DOMPurify from "isomorphic-dompurify";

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
  );

const app = new Hono().basePath("/api");

// CORS middleware - restricts API access to allowed origins only
app.use(
  "*",
  cors({
    origin: (origin) => {
      // If no origin header (e.g., server-to-server, curl), reject in production
      if (!origin) {
        return env.isProduction ? null : "*";
      }
      return isAllowedOrigin(origin) ? origin : null;
    },
    allowMethods: ["POST", "GET", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  }),
);

const createStore = (prefix: string): Store | undefined => {
  if (!env.upstash.isConfigured) {
    // In-memory store for local development (undefined = default in-memory)
    return undefined;
  }

  const redis = new Redis({
    url: env.upstash.url!,
    token: env.upstash.token!,
  });
  return new RedisStore({ client: redis, prefix });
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

// Apply rate limiters in order: hourly limits first, then per-minute, then body size
app.use(
  "/generate-improved",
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

    // Generate improved text using OpenAI
    const { output } = await generateImprovedText(body);

    // Sanitize improved text to prevent XSS (server-side defense in depth)
    const sanitizedImprovedText = DOMPurify.sanitize(output.improvedText, {
      ALLOWED_TAGS: [...ALLOWED_HTML_TAGS],
      ALLOWED_ATTR: [],
    });

    // Calculate achieved grade level from improved text
    const plainImprovedText = sanitizedImprovedText
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const achievedGradeLevel = calculateGradeLevel(plainImprovedText);

    const response: GenerateImprovedResponse = {
      improvedText: sanitizedImprovedText,
      changesMade: output.changesMade,
      criticalChanges: output.criticalChanges,
      replacements: output.replacements,
      achievedGradeLevel,
      simplificationNote: output.simplificationNote,
    };

    return c.json(response);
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
