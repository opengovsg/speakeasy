import { cors } from "hono/cors";
import { createMiddleware } from "hono/factory";

import { CONTENT_LIMITS } from "../src/lib/contentLimits.js";
import { isAllowedOrigin } from "../src/lib/cors.js";
import { getEnv } from "../src/lib/env.js";
import { GEO_403_TROUBLESHOOT_PATH_HEADER } from "../src/lib/geoForbiddenResponseHeaders.js";
import { countryFromVercelHeader, isSingaporeOrUnknownCountry } from "../src/lib/vercelGeo.js";
import { GENERATE_GUARD_ORDER } from "./generateGate.js";
import {
  globalDayLimiter,
  globalHourLimiter,
  globalMinuteLimiter,
  perIpDayLimiter,
  perIpHourLimiter,
  perIpMinuteLimiter,
} from "./rateLimiters.js";

const env = getEnv();

// Strictly require origin header for all production requests
// CORS only protects browser clients; non-browser clients (curl, scripts) bypass it entirely
// This middleware blocks non-browser requests to prevent unauthorized API access
export const originGuard = createMiddleware(async (c, next) => {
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

// CORS middleware for browser compatibility - sets appropriate response headers
export const corsMiddleware = cors({
  allowHeaders: ["Content-Type"],
  allowMethods: ["POST", "GET", "OPTIONS"],
  origin: (origin) => {
    // Origin already validated above in production, so an empty origin (Hono passes "" when the
    // header is missing) only reaches here outside production.
    if (origin.length === 0) {
      return "*";
    }

    return isAllowedOrigin(origin) ? origin : null;
  },
});

// Require Content-Type: application/json to ensure CORS preflight is triggered
// Simple requests (text/plain, form-urlencoded) bypass preflight and reach the server
// By requiring application/json, browsers must send OPTIONS first which CORS can block
export const validateContentType = createMiddleware(async (c, next) => {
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

export const enforceSingaporeGeo = createMiddleware(async (c, next) => {
  const country = countryFromVercelHeader(c.req.header("x-vercel-ip-country"));

  if (!isSingaporeOrUnknownCountry(country)) {
    c.header(
      GEO_403_TROUBLESHOOT_PATH_HEADER,
      `/geo-access-help?country=${encodeURIComponent(country)}`
    );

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
export const bodySizeLimiter = createMiddleware(async (c, next) => {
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

// Every per-IP limiter runs BEFORE any global one. hono-rate-limiter increments
// the store on every invocation before checking the limit, so a request rejected
// by a per-IP limiter must never reach a global counter.
// GENERATE_GUARD_ORDER is the same sequence api/generateImproved.tla.ts checks.
const generateImprovedGuardsByName = {
  bodySize: bodySizeLimiter,
  contentType: validateContentType,
  geo: enforceSingaporeGeo,
  globalDay: globalDayLimiter,
  globalHour: globalHourLimiter,
  globalMinute: globalMinuteLimiter,
  perIpDay: perIpDayLimiter,
  perIpHour: perIpHourLimiter,
  perIpMinute: perIpMinuteLimiter,
} as const;

export const generateImprovedGuards = GENERATE_GUARD_ORDER.map(
  (guard) => generateImprovedGuardsByName[guard]
);
