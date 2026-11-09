/**
 * Vercel serverless entry: Hono app for all `/api/*` routes (see vercel.json rewrite).
 * Includes health, CORS/origin checks, rate limits, and POST /generate-improved (with SG geo check).
 */
import { getRequestListener } from "@hono/node-server";
import { scan } from "@promptshield/core";
import { Hono } from "hono";
import type { Context } from "hono";
import { rateLimiter } from "hono-rate-limiter";
import { cors } from "hono/cors";
import { createMiddleware } from "hono/factory";
import { z } from "zod";

import { isAllowedOrigin } from "../src/lib/cors";
import { env } from "../src/lib/env";
import { GEO_403_TROUBLESHOOT_PATH_HEADER } from "../src/lib/geoForbiddenResponseHeaders";
import { getClientIpFromHeaders } from "../src/lib/getClientIp";
import { GuardrailBlockedError, runWithGuardrail } from "../src/lib/guardrailRunner";
import { extractPlainTextForSecurity } from "../src/lib/htmlUtils";
import {
  containsBlocklistedPhrase,
  containsInjectionPattern,
} from "../src/lib/promptInjectionBlocklist";
import { createStore } from "../src/lib/redis";
import type { GenerateImprovedRequest } from "../src/lib/types";
import { countryFromVercelHeader, isSingaporeOrUnknownCountry } from "../src/lib/vercelGeo";
import { runAnalysis } from "../src/utils/textAnalysis";

const handle = (app: Hono) => getRequestListener(app.fetch);

const jsonObjectSchema = z.record(z.string(), z.unknown());

const MIN_CONTENT_LENGTH = 10;

// 50KB max text length to prevent abuse
const MAX_CONTENT_LENGTH = 50_000;

// 100KB max request body size
const MAX_BODY_SIZE = 100_000;

// Single required field: content (HTML or plain text). Backend derives metrics and uses fixed target level.
const generateImprovedRequestSchema = z
  .object({
    htmlText: z
      .string()
      .max(MAX_CONTENT_LENGTH, `Content must not exceed ${MAX_CONTENT_LENGTH} characters`),
  })
  .refine((data) => data.htmlText.trim().length >= MIN_CONTENT_LENGTH, {
    message: `Content must be at least ${MIN_CONTENT_LENGTH} characters (after trimming whitespace)`,
  });

type SlimGenerateImprovedRequest = z.infer<typeof generateImprovedRequestSchema>;

class HttpError extends Error {
  readonly status: 400 | 413;

  constructor(status: 400 | 413, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

/** Build request for LLM from API payload. Only includes fields used in the prompt. */
function buildFullRequestFromHtmlText(htmlText: string): GenerateImprovedRequest {
  const { metrics, detectedAcronyms } = runAnalysis(htmlText);

  return {
    htmlText,
    metrics: {
      acronyms: detectedAcronyms.map((acronym) => ({ acronym })),
      jargonWords: metrics.jargonWords,
      longSentences: metrics.longSentences,
    },
  };
}

type JsonObject = z.infer<typeof jsonObjectSchema>;

/** Node request (from @hono/node-server). Vercel may set req.body when NODEJS_HELPERS is on. */
interface NodeIncoming {
  body?: string | JsonObject | unknown[] | null;
}

interface HonoNodeEnv {
  incoming?: NodeIncoming;
}

const honoNodeEnvSchema = z.object({ incoming: z.custom<NodeIncoming>().optional() });

function isHonoNodeEnv(value: unknown): value is HonoNodeEnv {
  return honoNodeEnvSchema.safeParse(value).success;
}

function bodyFromNodeIncoming(body: NodeIncoming["body"]): string | null {
  if (body === undefined || body === null) {
    return null;
  }

  const asString = z.string().safeParse(body);

  if (asString.success) {
    return asString.data;
  }

  return JSON.stringify(body);
}

async function readRequestBodyText(c: Context): Promise<string> {
  // Read raw body text first to validate actual size (defense against spoofed Content-Length)
  let rawText = await c.req.text();

  // Fallback: when Vercel Node helpers are enabled they consume the stream and set req.body;
  // adapter then sees empty body.
  const trimmed = rawText.trim();

  if (trimmed.length === 0 && isHonoNodeEnv(c.env)) {
    const fallback = bodyFromNodeIncoming(c.env.incoming?.body ?? null);

    if (fallback !== null) {
      rawText = fallback;
    }
  }

  return rawText;
}

function assertNonEmptyBody(rawText: string): void {
  if (rawText.trim().length === 0) {
    throw new HttpError(
      400,
      'Request body is required. Send a POST request with Content-Type: application/json and a JSON body containing htmlText (e.g. {"htmlText": "Your content here"}).'
    );
  }
}

function assertBodySize(rawText: string): void {
  const bodySize = new TextEncoder().encode(rawText).length;

  if (bodySize > MAX_BODY_SIZE) {
    throw new HttpError(413, `Request body too large. Maximum size is ${MAX_BODY_SIZE} bytes.`);
  }
}

function parseJsonBody(rawText: string): JsonObject {
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new HttpError(
      400,
      'Invalid JSON. Request body must be valid JSON with an htmlText field (e.g. {"htmlText": "Your content here"}).'
    );
  }

  const objectResult = jsonObjectSchema.safeParse(parsed);

  if (!objectResult.success) {
    throw new HttpError(
      400,
      'Invalid JSON. Request body must be a JSON object with an htmlText field (e.g. {"htmlText": "Your content here"}).'
    );
  }

  return objectResult.data;
}

function parseGenerateImprovedBody(rawBody: JsonObject): SlimGenerateImprovedRequest {
  // Validate request body with Zod (slim payload: content only; backend derives metrics and uses fixed target level)
  const parseResult = generateImprovedRequestSchema.safeParse(rawBody);

  if (!parseResult.success) {
    const [firstIssue] = parseResult.error.issues;
    throw new HttpError(400, firstIssue?.message ?? "Invalid request");
  }

  return parseResult.data;
}

function computePlainTextForSecurity(htmlText: string): string {
  return extractPlainTextForSecurity(htmlText);
}

function runSecurityPreflight(htmlText: string, plainText: string): string | null {
  // Reject obvious prompt-injection phrases (plainText has HTML entities decoded
  // so that e.g. `&#105;gnore previous instructions` is matched).
  if (containsBlocklistedPhrase(plainText)) {
    return "Your text contains phrasing we can't process. Please rephrase and try again.";
  }

  // Reject structural injection (e.g. breaking out of <user_text> wrapper).
  // Run on the RAW htmlText — extractPlainText would strip the marker before the
  // regex check could see it.
  if (containsInjectionPattern(htmlText)) {
    return "Your text contains formatting we can't process. Please rephrase and try again.";
  }

  // PromptShield – reject content with invisible chars, BIDI, homoglyphs, etc.
  const shieldResult = scan(plainText, { stopOnFirstThreat: true });

  if (!shieldResult.isClean) {
    return "Your text contains characters we can't process. Please paste plain text only and remove any special or hidden characters, then try again.";
  }

  return null;
}

async function prepareGenerateImprovedInput(
  c: Context
): Promise<{ fullRequest: GenerateImprovedRequest; plainText: string }> {
  const rawText = await readRequestBodyText(c);
  assertNonEmptyBody(rawText);
  assertBodySize(rawText);

  const rawBody = parseJsonBody(rawText);
  const slimBody = parseGenerateImprovedBody(rawBody);

  const fullRequest = buildFullRequestFromHtmlText(slimBody.htmlText);
  const plainText = computePlainTextForSecurity(slimBody.htmlText);

  const securityError = runSecurityPreflight(slimBody.htmlText, plainText);

  if (securityError !== null) {
    throw new HttpError(400, securityError);
  }

  return { fullRequest, plainText };
}

const app = new Hono().basePath("/api");

// Strictly require origin header for all production requests
// CORS only protects browser clients; non-browser clients (curl, scripts) bypass it entirely
// This middleware blocks non-browser requests to prevent unauthorized API access
const originGuard = createMiddleware(async (c, next) => {
  if (env.isProduction) {
    const origin = c.req.header("origin");

    if (origin === undefined || origin.length === 0) {
      return c.json({ error: "Forbidden: Origin header required" }, 403);
    }

    if (!isAllowedOrigin(origin)) {
      return c.json({ error: "Forbidden: Invalid origin" }, 403);
    }
  }

  return await next().then(() => c.res);
});

app.use("*", originGuard);

// CORS middleware for browser compatibility - sets appropriate response headers
app.use(
  "*",
  cors({
    allowHeaders: ["Content-Type"],
    allowMethods: ["POST", "GET", "OPTIONS"],
    origin: (origin) => {
      // Origin already validated above in production
      if (origin === undefined || origin.length === 0) {
        return env.isProduction ? null : "*";
      }

      return isAllowedOrigin(origin) ? origin : null;
    },
  })
);

// =============================================================================
// CSRF Protection Middleware
// =============================================================================

// Require Content-Type: application/json to ensure CORS preflight is triggered
// Simple requests (text/plain, form-urlencoded) bypass preflight and reach the server
// By requiring application/json, browsers must send OPTIONS first which CORS can block
const validateContentType = createMiddleware(async (c, next) => {
  const contentType = c.req.header("content-type");

  // Require application/json for POST requests
  if (
    c.req.method === "POST" &&
    (contentType === undefined || !contentType.includes("application/json"))
  ) {
    return c.json({ error: "Content-Type must be application/json" }, 415);
  }

  return await next().then(() => c.res);
});

const getClientIp = (c: Context) =>
  getClientIpFromHeaders({
    xForwardedFor: c.req.header("x-forwarded-for"),
    xRealIp: c.req.header("x-real-ip"),
  });

// =============================================================================
// Per-minute rate limiters (burst protection)
// =============================================================================

// Per-IP rate limiter: 10 requests per minute per IP
const perIpMinuteLimiter = rateLimiter({
  keyGenerator: getClientIp,
  // max 10 requests per window per IP
  limit: 10,
  standardHeaders: "draft-6",
  store: createStore("rl:ip:min:"),
  // 1 minute
  windowMs: 60 * 1000,
});

// Global rate limiter: 30 requests per minute across all IPs (DDoS protection)
// Reduced from 100 to limit financial exposure from unauthenticated API abuse
const globalMinuteLimiter = rateLimiter({
  // same key for all requests
  keyGenerator: () => "global",
  // max 30 requests per window total
  limit: 30,
  standardHeaders: "draft-6",
  store: createStore("rl:global:min:"),
  // 1 minute
  windowMs: 60 * 1000,
});

// =============================================================================
// Per-hour rate limiters (sustained attack protection)
// =============================================================================

// Per-IP hourly limiter: 100 requests per hour per IP
// Prevents sustained abuse from a single source (~1.67 req/min average)
const perIpHourLimiter = rateLimiter({
  keyGenerator: getClientIp,
  // max 100 requests per hour per IP
  limit: 100,
  standardHeaders: "draft-6",
  store: createStore("rl:ip:hour:"),
  // 1 hour
  windowMs: 60 * 60 * 1000,
});

// Global hourly limiter: 500 requests per hour across all IPs
// Caps maximum daily API cost exposure (~$360/day at $0.03/request)
const globalHourLimiter = rateLimiter({
  keyGenerator: () => "global",
  // max 500 requests per hour total
  limit: 500,
  standardHeaders: "draft-6",
  store: createStore("rl:global:hour:"),
  // 1 hour
  windowMs: 60 * 60 * 1000,
});

// =============================================================================
// Per-day rate limiters (daily quota / cost ceiling)
// =============================================================================

// Per-IP daily limiter: 200 requests per day per IP
// Provides a hard daily quota per user/network source.
const perIpDayLimiter = rateLimiter({
  keyGenerator: getClientIp,
  // max 200 requests per day per IP
  limit: 200,
  standardHeaders: "draft-6",
  store: createStore("rl:ip:day:"),
  // 24 hours
  windowMs: 24 * 60 * 60 * 1000,
});

// Global daily limiter: 1,000 requests per day across all IPs
// Caps absolute daily API cost exposure even under distributed abuse.
const globalDayLimiter = rateLimiter({
  keyGenerator: () => "global",
  // max 1,000 requests per day total
  limit: 1000,
  standardHeaders: "draft-6",
  store: createStore("rl:global:day:"),
  // 24 hours
  windowMs: 24 * 60 * 60 * 1000,
});

const enforceSingaporeGeo = createMiddleware(async (c, next) => {
  const country = countryFromVercelHeader(c.req.header("x-vercel-ip-country"));

  if (!isSingaporeOrUnknownCountry(country)) {
    const troubleshoot =
      country === null
        ? "/geo-access-help"
        : `/geo-access-help?country=${encodeURIComponent(country)}`;

    c.header(GEO_403_TROUBLESHOOT_PATH_HEADER, troubleshoot);

    return c.json(
      {
        error:
          "This prototype is only available from Singapore. Your connection does not appear to be from an allowed region.",
      },
      403
    );
  }

  return await next().then(() => c.res);
});

// Content-Length check middleware to reject oversized requests early
const bodySizeLimiter = createMiddleware(async (c, next) => {
  const contentLength = c.req.header("content-length");

  if (contentLength !== undefined && contentLength.length > 0) {
    const size = Math.trunc(Number(contentLength));

    if (!Number.isNaN(size) && size > MAX_BODY_SIZE) {
      return c.json(
        { error: `Request body too large. Maximum size is ${MAX_BODY_SIZE} bytes.` },
        413
      );
    }
  }

  return await next().then(() => c.res);
});

// Apply CSRF protection and rate limiters in order:
// 1. Content-Type validation (reject non-JSON requests)
// 2. Daily limits, then hourly limits, then per-minute limits
// 3. Body size limiter (reject oversized requests early)
//
// Within each tier, per-IP runs BEFORE global. hono-rate-limiter increments
// the store on every invocation before checking the limit, so if global ran
// first a single noisy IP would inflate the global counter with its own
// rejected attempts and starve every other user until the window resets.
// Note: Origin validation is handled globally before CORS middleware
app.use(
  "/generate-improved",
  enforceSingaporeGeo,
  validateContentType,
  perIpDayLimiter,
  globalDayLimiter,
  perIpHourLimiter,
  globalHourLimiter,
  perIpMinuteLimiter,
  globalMinuteLimiter,
  bodySizeLimiter
);

app.post("/generate-improved", async (c) => {
  try {
    const { fullRequest, plainText } = await prepareGenerateImprovedInput(c);

    try {
      const result = await runWithGuardrail(fullRequest, plainText);

      return c.json(result);
    } catch (error) {
      if (error instanceof GuardrailBlockedError) {
        return c.json(
          {
            error:
              "Your text appears to contain instructions we can't process. Please submit only the content you want simplified.",
          },
          400
        );
      }

      throw error;
    }
  } catch (error) {
    if (error instanceof HttpError) {
      return c.json({ error: error.message }, error.status);
    }

    // Log detailed error server-side for debugging (never expose to client)
    console.error("Error generating improved version:", error);

    return c.json(
      {
        error: "Failed to generate improved version. Please try again later.",
      },
      500
    );
  }
});

// Health check endpoint
app.get("/health", (c) => c.json({ status: "ok", timestamp: new Date().toISOString() }));

export const config = {
  runtime: "nodejs",
};

export default handle(app);
