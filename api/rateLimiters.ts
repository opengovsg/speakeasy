import type { Context } from "hono";
import { rateLimiter } from "hono-rate-limiter";

import { RATE_LIMIT_WINDOW_MS, RATE_LIMITS } from "../src/lib/contentLimits.js";
import { getClientIpFromHeaders } from "../src/lib/getClientIp.js";
import { createStore } from "../src/lib/redis.js";

const getClientIp = (c: Context) =>
  getClientIpFromHeaders({
    xForwardedFor: c.req.header("x-forwarded-for"),
    xRealIp: c.req.header("x-real-ip"),
  });

// Per-IP rate limiter: 10 requests per minute per IP
export const perIpMinuteLimiter = rateLimiter({
  keyGenerator: getClientIp,
  limit: RATE_LIMITS.perIp.perMinute,
  standardHeaders: "draft-6",
  store: createStore("rl:ip:min:"),
  windowMs: RATE_LIMIT_WINDOW_MS.minute,
});

// Global rate limiter: 30 requests per minute across all IPs (DDoS protection)
export const globalMinuteLimiter = rateLimiter({
  keyGenerator: () => "global",
  limit: RATE_LIMITS.global.perMinute,
  standardHeaders: "draft-6",
  store: createStore("rl:global:min:"),
  windowMs: RATE_LIMIT_WINDOW_MS.minute,
});

// Per-IP hourly limiter: 100 requests per hour per IP
export const perIpHourLimiter = rateLimiter({
  keyGenerator: getClientIp,
  limit: RATE_LIMITS.perIp.perHour,
  standardHeaders: "draft-6",
  store: createStore("rl:ip:hour:"),
  windowMs: RATE_LIMIT_WINDOW_MS.hour,
});

// Global hourly limiter: 500 requests per hour across all IPs
export const globalHourLimiter = rateLimiter({
  keyGenerator: () => "global",
  limit: RATE_LIMITS.global.perHour,
  standardHeaders: "draft-6",
  store: createStore("rl:global:hour:"),
  windowMs: RATE_LIMIT_WINDOW_MS.hour,
});

// Per-IP daily limiter: 200 requests per day per IP
export const perIpDayLimiter = rateLimiter({
  keyGenerator: getClientIp,
  limit: RATE_LIMITS.perIp.perDay,
  standardHeaders: "draft-6",
  store: createStore("rl:ip:day:"),
  windowMs: RATE_LIMIT_WINDOW_MS.day,
});

// Global daily limiter: 1,000 requests per day across all IPs
export const globalDayLimiter = rateLimiter({
  keyGenerator: () => "global",
  limit: RATE_LIMITS.global.perDay,
  standardHeaders: "draft-6",
  store: createStore("rl:global:day:"),
  windowMs: RATE_LIMIT_WINDOW_MS.day,
});
