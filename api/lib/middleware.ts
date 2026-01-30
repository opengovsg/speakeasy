import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import type { Store } from "hono-rate-limiter";
import { RedisStore } from "@hono-rate-limiter/redis";
import { Redis } from "@upstash/redis";
import { isAllowedOrigin } from "../../src/lib/cors";
import { env } from "../../src/lib/env";

// =============================================================================
// Origin Validation Middleware
// =============================================================================

/**
 * Strictly require origin header for all production requests.
 * CORS only protects browser clients; non-browser clients (curl, scripts) bypass it entirely.
 * This middleware blocks non-browser requests to prevent unauthorized API access.
 */
export const originValidation = async (c: Context, next: () => Promise<void>) => {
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
};

// =============================================================================
// CORS Configuration
// =============================================================================

/**
 * CORS middleware configuration for browser compatibility.
 * Sets appropriate response headers based on allowed origins.
 */
export const corsMiddleware = cors({
  origin: (origin) => {
    // Origin already validated by originValidation middleware in production
    if (!origin) {
      return env.isProduction ? null : "*";
    }
    return isAllowedOrigin(origin) ? origin : null;
  },
  allowMethods: ["POST", "GET", "OPTIONS"],
  allowHeaders: ["Content-Type"],
});

// =============================================================================
// CSRF Protection Middleware
// =============================================================================

/**
 * Require Content-Type: application/json to ensure CORS preflight is triggered.
 * Simple requests (text/plain, form-urlencoded) bypass preflight and reach the server.
 * By requiring application/json, browsers must send OPTIONS first which CORS can block.
 */
export const validateContentType = async (c: Context, next: () => Promise<void>) => {
  const contentType = c.req.header("content-type");

  // Require application/json for POST requests
  if (c.req.method === "POST" && !contentType?.includes("application/json")) {
    return c.json({ error: "Content-Type must be application/json" }, 415);
  }

  await next();
};

// =============================================================================
// Redis Store Factory
// =============================================================================

/**
 * Creates a rate limiter store (Redis for production, in-memory for development).
 * @param prefix - The key prefix for Redis storage
 * @returns A Store instance or undefined for in-memory fallback
 */
export const createRateLimitStore = (prefix: string): Store | undefined => {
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

// =============================================================================
// Request Helpers
// =============================================================================

/**
 * Extracts the client IP address from the request headers.
 * Uses x-forwarded-for header (set by reverse proxies) or falls back to "anonymous".
 */
export const getClientIp = (c: Context) =>
  c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous";

// =============================================================================
// Body Size Limiter Factory
// =============================================================================

/**
 * Creates a middleware that checks Content-Length header to reject oversized requests early.
 * @param maxBodySize - Maximum allowed body size in bytes
 * @returns Middleware function
 */
export const createBodySizeLimiter = (maxBodySize: number) => {
  return async (c: Context, next: () => Promise<void>) => {
    const contentLength = c.req.header("content-length");
    if (contentLength) {
      const size = parseInt(contentLength, 10);
      if (!Number.isNaN(size) && size > maxBodySize) {
        return c.json(
          { error: `Request body too large. Maximum size is ${maxBodySize} bytes.` },
          413,
        );
      }
    }
    await next();
  };
};

// =============================================================================
// Request Body Validation Helpers
// =============================================================================

/**
 * Validates actual body size (defense against spoofed Content-Length header).
 * @param rawText - The raw request body text
 * @param maxBodySize - Maximum allowed body size in bytes
 * @returns Object with isValid flag and error response if invalid
 */
export const validateBodySize = (rawText: string, maxBodySize: number) => {
  const bodySize = new TextEncoder().encode(rawText).length;
  if (bodySize > maxBodySize) {
    return {
      isValid: false,
      error: `Request body too large. Maximum size is ${maxBodySize} bytes.`,
    };
  }
  return { isValid: true, error: null };
};

/**
 * Safely parses JSON from request text.
 * @param rawText - The raw request body text
 * @returns Object with parsed data or error
 */
export const parseJsonBody = (rawText: string): { data: unknown; error: string | null } => {
  try {
    return { data: JSON.parse(rawText), error: null };
  } catch {
    return { data: null, error: "Invalid JSON" };
  }
};

// =============================================================================
// Hono App Factory
// =============================================================================

/**
 * Creates a Hono app with common middleware pre-configured.
 * Includes origin validation and CORS middleware.
 * @param basePath - The base path for all routes (e.g., "/api")
 * @returns Configured Hono app instance
 */
export const createApiApp = (basePath: string = "/api") => {
  const app = new Hono().basePath(basePath);

  // Apply common middleware
  app.use("*", originValidation);
  app.use("*", corsMiddleware);

  return app;
};

// =============================================================================
// Health Check Handler
// =============================================================================

/**
 * Standard health check response handler.
 */
export const healthCheckHandler = (c: Context) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
};

// =============================================================================
// Edge Runtime Config
// =============================================================================

/**
 * Standard edge runtime configuration for Vercel.
 */
export const edgeRuntimeConfig = {
  runtime: "edge",
} as const;
