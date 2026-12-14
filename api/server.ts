/**
 * Vercel serverless entry: Hono app for all `/api/*` routes (see vercel.json rewrite).
 * Includes health, CORS/origin checks, rate limits, and POST /generate-improved (with SG geo check).
 */
import { getRequestListener } from "@hono/node-server";
import { scan } from "@promptshield/core";
import { Cause, Data, Effect, Result, Schema } from "effect";
import { Hono } from "hono";
import type { Context } from "hono";
import { rateLimiter } from "hono-rate-limiter";
import { cors } from "hono/cors";
import { createMiddleware } from "hono/factory";

import { CONTENT_LIMITS, RATE_LIMITS, RATE_LIMIT_WINDOW_MS } from "../src/lib/contentLimits.js";
import { isAllowedOrigin } from "../src/lib/cors.js";
import { env } from "../src/lib/env.js";
import { GEO_403_TROUBLESHOOT_PATH_HEADER } from "../src/lib/geoForbiddenResponseHeaders.js";
import { getClientIpFromHeaders } from "../src/lib/getClientIp.js";
import { GuardrailBlockedError, runWithGuardrail } from "../src/lib/guardrailRunner.js";
import { extractPlainTextForSecurity } from "../src/lib/htmlUtils.js";
import {
  containsBlocklistedPhrase,
  containsInjectionPattern,
} from "../src/lib/promptInjectionBlocklist.js";
import { createStore } from "../src/lib/redis.js";
import {
  generateImprovedRequestSchema,
  issueMessage,
  jsonObjectSchema,
} from "../src/lib/schema.js";
import type { GenerateImprovedRequest } from "../src/lib/types.js";
import { countryFromVercelHeader, isSingaporeOrUnknownCountry } from "../src/lib/vercelGeo.js";
import { runAnalysis } from "../src/utils/textAnalysis.js";

const handle = (app: Hono) => getRequestListener(app.fetch);

const GENERATE_FAILED = "Failed to generate improved version. Please try again later.";

class HttpError extends Data.TaggedError("HttpError")<{
  readonly cause?: unknown;
  readonly message: string;
  readonly status: 400 | 413 | 500;
}> {}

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

/** Node request (from @hono/node-server). Vercel may set req.body when NODEJS_HELPERS is on. */
interface JsonRecord {
  readonly [key: string]: JsonValue;
}

type JsonValue = string | number | boolean | null | readonly JsonValue[] | JsonRecord;

interface NodeIncoming {
  readonly body?: JsonValue;
}

const honoNodeEnvSchema = Schema.Struct({
  incoming: Schema.optionalKey(Schema.Unknown),
});

function isHonoNodeEnv(value: unknown): value is { readonly incoming?: NodeIncoming } {
  return Result.isSuccess(Schema.decodeUnknownResult(honoNodeEnvSchema)(value));
}

function bodyFromNodeIncoming(body: JsonValue | undefined): string | null {
  if (body === undefined || body === null) {
    return null;
  }

  const asString = Schema.decodeUnknownResult(Schema.String)(body);

  if (Result.isSuccess(asString)) {
    return asString.success;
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
    const fallback = bodyFromNodeIncoming(c.env.incoming?.body);

    if (fallback !== null) {
      rawText = fallback;
    }
  }

  return rawText;
}

const INVALID_JSON =
  'Invalid JSON. Request body must be valid JSON with an htmlText field (e.g. {"htmlText": "Your content here"}).';

const INVALID_JSON_OBJECT =
  'Invalid JSON. Request body must be a JSON object with an htmlText field (e.g. {"htmlText": "Your content here"}).';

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

const prepareGenerateImprovedInput = (c: Context) =>
  Effect.gen(function* readGenerateInput() {
    const rawText = yield* Effect.tryPromise({
      catch: (cause) => new HttpError({ cause, message: GENERATE_FAILED, status: 500 }),
      try: async () => await readRequestBodyText(c),
    });

    if (rawText.trim().length === 0) {
      return yield* new HttpError({
        message:
          'Request body is required. Send a POST request with Content-Type: application/json and a JSON body containing htmlText (e.g. {"htmlText": "Your content here"}).',
        status: 400,
      });
    }

    const bodySize = new TextEncoder().encode(rawText).length;

    if (bodySize > CONTENT_LIMITS.maxBodyBytes) {
      return yield* new HttpError({
        message: `Request body too large. Maximum size is ${CONTENT_LIMITS.maxBodyBytes} bytes.`,
        status: 413,
      });
    }

    const parsed = yield* Effect.try({
      catch: () => new HttpError({ message: INVALID_JSON, status: 400 }),
      try: () => {
        const value: unknown = JSON.parse(rawText);

        return value;
      },
    });

    const objectResult = Schema.decodeUnknownResult(jsonObjectSchema)(parsed);

    if (Result.isFailure(objectResult)) {
      return yield* new HttpError({ message: INVALID_JSON_OBJECT, status: 400 });
    }

    const parseResult = Schema.decodeUnknownResult(generateImprovedRequestSchema)(
      objectResult.success
    );

    if (Result.isFailure(parseResult)) {
      return yield* new HttpError({ message: issueMessage(parseResult.failure), status: 400 });
    }

    const fullRequest = buildFullRequestFromHtmlText(parseResult.success.htmlText);
    const plainText = extractPlainTextForSecurity(parseResult.success.htmlText);
    const securityError = runSecurityPreflight(parseResult.success.htmlText, plainText);

    if (securityError !== null) {
      return yield* new HttpError({ message: securityError, status: 400 });
    }

    return { fullRequest, plainText };
  });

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
  limit: RATE_LIMITS.perIp.perMinute,
  standardHeaders: "draft-6",
  store: createStore("rl:ip:min:"),
  windowMs: RATE_LIMIT_WINDOW_MS.minute,
});

// Global rate limiter: 30 requests per minute across all IPs (DDoS protection)
// Reduced from 100 to limit financial exposure from unauthenticated API abuse
const globalMinuteLimiter = rateLimiter({
  // same key for all requests
  keyGenerator: () => "global",
  limit: RATE_LIMITS.global.perMinute,
  standardHeaders: "draft-6",
  store: createStore("rl:global:min:"),
  windowMs: RATE_LIMIT_WINDOW_MS.minute,
});

// =============================================================================
// Per-hour rate limiters (sustained attack protection)
// =============================================================================

// Per-IP hourly limiter: 100 requests per hour per IP
// Prevents sustained abuse from a single source (~1.67 req/min average)
const perIpHourLimiter = rateLimiter({
  keyGenerator: getClientIp,
  limit: RATE_LIMITS.perIp.perHour,
  standardHeaders: "draft-6",
  store: createStore("rl:ip:hour:"),
  windowMs: RATE_LIMIT_WINDOW_MS.hour,
});

// Global hourly limiter: 500 requests per hour across all IPs
// Caps maximum daily API cost exposure (~$360/day at $0.03/request)
const globalHourLimiter = rateLimiter({
  keyGenerator: () => "global",
  limit: RATE_LIMITS.global.perHour,
  standardHeaders: "draft-6",
  store: createStore("rl:global:hour:"),
  windowMs: RATE_LIMIT_WINDOW_MS.hour,
});

// =============================================================================
// Per-day rate limiters (daily quota / cost ceiling)
// =============================================================================

// Per-IP daily limiter: 200 requests per day per IP
// Provides a hard daily quota per user/network source.
const perIpDayLimiter = rateLimiter({
  keyGenerator: getClientIp,
  limit: RATE_LIMITS.perIp.perDay,
  standardHeaders: "draft-6",
  store: createStore("rl:ip:day:"),
  windowMs: RATE_LIMIT_WINDOW_MS.day,
});

// Global daily limiter: 1,000 requests per day across all IPs
// Caps absolute daily API cost exposure even under distributed abuse.
const globalDayLimiter = rateLimiter({
  keyGenerator: () => "global",
  limit: RATE_LIMITS.global.perDay,
  standardHeaders: "draft-6",
  store: createStore("rl:global:day:"),
  windowMs: RATE_LIMIT_WINDOW_MS.day,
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

    if (!Number.isNaN(size) && size > CONTENT_LIMITS.maxBodyBytes) {
      return c.json(
        { error: `Request body too large. Maximum size is ${CONTENT_LIMITS.maxBodyBytes} bytes.` },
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

const GUARDRAIL_REJECTED =
  "Your text appears to contain instructions we can't process. Please submit only the content you want simplified.";

app.post("/generate-improved", async (c) => {
  const program = prepareGenerateImprovedInput(c).pipe(
    Effect.flatMap(({ fullRequest, plainText }) => runWithGuardrail(fullRequest, plainText)),
    Effect.map((result) => ({ body: result, status: 200 as const })),
    Effect.catchCause(
      (
        cause
      ): Effect.Effect<{
        readonly body: { readonly error: string };
        readonly status: 400 | 413 | 500;
      }> => {
        const error = Cause.squash(cause);

        if (error instanceof HttpError) {
          if (error.status === 500) {
            console.error("Error generating improved version:", error.cause ?? error);
          }

          return Effect.succeed({ body: { error: error.message }, status: error.status });
        }

        if (error instanceof GuardrailBlockedError) {
          return Effect.succeed({ body: { error: GUARDRAIL_REJECTED }, status: 400 });
        }

        // Log detailed error server-side for debugging (never expose to client)
        console.error("Error generating improved version:", error);

        return Effect.succeed({ body: { error: GENERATE_FAILED }, status: 500 });
      }
    )
  );

  const result = await Effect.runPromise(program);

  return c.json(result.body, result.status);
});

// Health check endpoint
app.get("/health", (c) => c.json({ status: "ok", timestamp: new Date().toISOString() }));

export const config = {
  runtime: "nodejs",
};

export default handle(app);
