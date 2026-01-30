import { handle } from "hono/vercel";
import { rateLimiter } from "hono-rate-limiter";
import { z } from "zod";
import { calculateGradeLevel } from "../src/lib/gradeLevel";
import { generateImprovedText } from "./lib/prompts/generate-improved";
import { extractPlainText } from "../src/lib/htmlUtils";
import type { GenerateImprovedResponse } from "../src/lib/types";
import {
  createApiApp,
  createRateLimitStore,
  createBodySizeLimiter,
  validateContentType,
  validateBodySize,
  parseJsonBody,
  getClientIp,
  healthCheckHandler,
  edgeRuntimeConfig,
} from "./lib/middleware";

// =============================================================================
// Endpoint-specific Constants
// =============================================================================

const MIN_CONTENT_LENGTH = 10;
const MAX_CONTENT_LENGTH = 50_000; // 50KB max text length to prevent abuse
const MAX_BODY_SIZE = 100_000; // 100KB max request body size
const MIN_GRADE_LEVEL = 1;
const MAX_GRADE_LEVEL = 20;

// =============================================================================
// Request Validation Schemas
// =============================================================================

const metricsSchema = z.object({
  readingEaseScore: z.number(),
  avgWordsPerSentence: z.number(),
  avgSyllablesPerWord: z.number(),
  jargonCount: z.number(),
  jargonPercentage: z.number(),
  jargonWords: z.array(z.string()),
  acronyms: z.array(z.object({ acronym: z.string() })),
});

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

// =============================================================================
// App Setup
// =============================================================================

const app = createApiApp("/api");

// =============================================================================
// Endpoint-specific Rate Limiters
// =============================================================================

// Per-minute rate limiters (burst protection)

// Per-IP rate limiter: 20 requests per minute per IP
const perIpMinuteLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  limit: 20, // max 20 requests per window per IP
  standardHeaders: "draft-6",
  keyGenerator: getClientIp,
  store: createRateLimitStore("rl:ip:min:"),
});

// Global rate limiter: 30 requests per minute across all IPs (DDoS protection)
// Reduced from 100 to limit financial exposure from unauthenticated API abuse
const globalMinuteLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  limit: 30, // max 30 requests per window total
  standardHeaders: "draft-6",
  keyGenerator: () => "global", // same key for all requests
  store: createRateLimitStore("rl:global:min:"),
});

// Per-hour rate limiters (sustained attack protection)

// Per-IP hourly limiter: 100 requests per hour per IP
// Prevents sustained abuse from a single source (~1.67 req/min average)
const perIpHourLimiter = rateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 100, // max 100 requests per hour per IP
  standardHeaders: "draft-6",
  keyGenerator: getClientIp,
  store: createRateLimitStore("rl:ip:hour:"),
});

// Global hourly limiter: 500 requests per hour across all IPs
// Caps maximum daily API cost exposure (~$360/day at $0.03/request)
const globalHourLimiter = rateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 500, // max 500 requests per hour total
  standardHeaders: "draft-6",
  keyGenerator: () => "global",
  store: createRateLimitStore("rl:global:hour:"),
});

// Body size limiter for this endpoint
const bodySizeLimiter = createBodySizeLimiter(MAX_BODY_SIZE);

// =============================================================================
// Middleware Stack for /generate-improved
// =============================================================================

// Apply CSRF protection and rate limiters in order:
// 1. Content-Type validation (reject non-JSON requests)
// 2. Hourly limits, then per-minute limits (burst protection)
// 3. Body size limiter
// Note: Origin validation is handled globally by createApiApp
app.use(
  "/generate-improved",
  validateContentType,
  globalHourLimiter,
  globalMinuteLimiter,
  perIpHourLimiter,
  perIpMinuteLimiter,
  bodySizeLimiter,
);

// =============================================================================
// Route Handlers
// =============================================================================

app.post("/generate-improved", async (c) => {
  try {
    // Read raw body text first to validate actual size (defense against spoofed Content-Length)
    const rawText = await c.req.text();
    const bodySizeValidation = validateBodySize(rawText, MAX_BODY_SIZE);
    if (!bodySizeValidation.isValid) {
      return c.json({ error: bodySizeValidation.error }, 413);
    }

    // Parse JSON from validated text
    const { data: rawBody, error: jsonError } = parseJsonBody(rawText);
    if (jsonError) {
      return c.json({ error: jsonError }, 400);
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

    // Calculate achieved grade level from improved text
    const plainImprovedText = output.improvedText
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const achievedGradeLevel = calculateGradeLevel(plainImprovedText);

    const response: GenerateImprovedResponse = {
      improvedText: output.improvedText,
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
app.get("/health", healthCheckHandler);

// =============================================================================
// Export
// =============================================================================

export const config = edgeRuntimeConfig;

export default handle(app);
