import { describe, expect, mock, test } from "bun:test";

import { Hono } from "hono";

import { RATE_LIMITS } from "../src/lib/contentLimits";
import { tokenAllowed } from "./generateGateChecks";

process.env.KV_REST_API_TOKEN = "test-token";

process.env.KV_REST_API_URL = "https://example.upstash.io";

process.env.NODE_ENV = "test";

const hits = { value: 1 };

const store = () => ({
  decrement() {},
  increment: () => ({ resetTime: new Date(Date.now() + 60_000), totalHits: hits.value }),
  localKeys: true,
  resetKey() {},
});

void mock.module("../src/lib/redis.ts", () => ({
  createStore: store,
}));

void mock.module("../src/lib/redis.js", () => ({
  createStore: store,
}));

const {
  globalDayLimiter,
  globalHourLimiter,
  globalMinuteLimiter,
  perIpDayLimiter,
  perIpHourLimiter,
  perIpMinuteLimiter,
} = await import("./rateLimiters");

const limiters = [
  ["per-IP minute", perIpMinuteLimiter, RATE_LIMITS.perIp.perMinute],
  ["global minute", globalMinuteLimiter, RATE_LIMITS.global.perMinute],
  ["per-IP hour", perIpHourLimiter, RATE_LIMITS.perIp.perHour],
  ["global hour", globalHourLimiter, RATE_LIMITS.global.perHour],
  ["per-IP day", perIpDayLimiter, RATE_LIMITS.perIp.perDay],
  ["global day", globalDayLimiter, RATE_LIMITS.global.perDay],
] as const;

describe("rate limiters", () => {
  test.each(limiters)("%s limiter advertises its draft-6 limit", async (_name, limiter, limit) => {
    const app = new Hono();
    app.use(limiter);
    app.get("/", (c) => c.text("ok"));

    const response = await app.request("/", { headers: { "x-real-ip": "203.0.113.9" } });

    expect(response.status).toBe(200);
    expect(response.headers.get("RateLimit-Limit")).toBe(String(limit));
  });

  test.each(limiters)(
    "%s limiter rejects when tokenAllowed rejects the hit",
    async (_name, limiter, limit) => {
      const app = new Hono();
      app.use(limiter);
      app.get("/", (c) => c.text("ok"));

      hits.value = limit;
      const allowed = await app.request("/", { headers: { "x-real-ip": "203.0.113.9" } });
      expect(allowed.status).toBe(tokenAllowed(hits.value, limit) ? 200 : 429);

      hits.value = limit + 1;
      const rejected = await app.request("/", { headers: { "x-real-ip": "203.0.113.9" } });
      expect(rejected.status).toBe(tokenAllowed(hits.value, limit) ? 200 : 429);

      hits.value = 1;
    }
  );
});
