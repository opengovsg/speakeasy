// Property test (fast-check) for the /generate-improved limiter chain against the real Hono app.
// Runs in its own process (it mocks modules server.test.ts mocks differently):
//   bun run test:rate-limits
import { expect, mock, test } from "bun:test";

import { Effect } from "effect";
import * as fc from "fast-check";

import { RATE_LIMIT_WINDOW_MS, RATE_LIMITS } from "../src/lib/contentLimits";

process.env.AI_GATEWAY_API_KEY = "test-key";

process.env.KV_REST_API_TOKEN = "test-token";

process.env.KV_REST_API_URL = "https://example.upstash.io";

process.env.NODE_ENV = "test";

// Fake clock + fixed-window store, like the Upstash store: a counter per key per window.
let now = 0;

const hits = new Map<string, { count: number; resetAt: number }>();

const windowOf = (prefix: string) => {
  if (prefix.includes(":min:")) {
    return RATE_LIMIT_WINDOW_MS.minute;
  }

  if (prefix.includes(":hour:")) {
    return RATE_LIMIT_WINDOW_MS.hour;
  }

  return RATE_LIMIT_WINDOW_MS.day;
};

const createStore = (prefix: string) => ({
  decrement: (key: string) => {
    const entry = hits.get(prefix + key);

    if (entry !== undefined) {
      entry.count -= 1;
    }
  },
  increment: (key: string) => {
    const k = prefix + key;
    const current = hits.get(k);

    const entry =
      current === undefined || now >= current.resetAt
        ? { count: 0, resetAt: now + windowOf(prefix) }
        : current;

    entry.count += 1;
    hits.set(k, entry);

    return { resetTime: new Date(entry.resetAt), totalHits: entry.count };
  },
  localKeys: true,
  prefix,
  resetKey: (key: string) => hits.delete(prefix + key),
});

const ai = {
  generateStructured: () =>
    Effect.succeed({ changesMade: [], improvedText: "Short text.", replacements: [], safe: true }),
};

void mock.module("../src/lib/aiGateway.ts", () => ai);

void mock.module("../src/lib/aiGateway.js", () => ai);

void mock.module("../src/lib/redis.ts", () => ({ createStore }));

void mock.module("../src/lib/redis.js", () => ({ createStore }));

const { app } = await import("./server");

const BODY = JSON.stringify({ htmlText: "Please shorten this sentence." });

const post = async (ip: string) => {
  const response = await app.request("/api/generate-improved", {
    body: BODY,
    headers: { "content-type": "application/json", "x-real-ip": ip },
    method: "POST",
  });

  return response.status;
};

const heavyIp = (client: number) => `10.0.${client}.1`;

test("clients over their own quota cannot use up the global budget", async () => {
  await fc.assert(
    fc.property(fc.integer({ max: 4, min: 0 }), async (heavyClients) => {
      hits.clear();
      now = 0;

      // Each heavy client uses its full hourly quota, one minute's worth at a time.
      const minutes = RATE_LIMITS.perIp.perHour / RATE_LIMITS.perIp.perMinute;

      for (let c = 0; c < heavyClients; c += 1) {
        for (let m = 0; m < minutes; m += 1) {
          now += RATE_LIMIT_WINDOW_MS.minute;

          for (let r = 0; r < RATE_LIMITS.perIp.perMinute; r += 1) {
            // oxlint-disable-next-line no-await-in-loop -- requests must hit the limiter in order
            await post(heavyIp(c));
          }
        }
      }

      // Next minute: the heavy clients keep retrying (all rejected: hourly quota used up)...
      now += RATE_LIMIT_WINDOW_MS.minute;

      for (let c = 0; c < heavyClients; c += 1) {
        for (let r = 0; r < RATE_LIMITS.perIp.perMinute; r += 1) {
          // oxlint-disable-next-line no-await-in-loop -- requests must hit the limiter in order
          const status = await post(heavyIp(c));

          expect(status, "heavy client is over its hourly quota").toBe(429);
        }
      }

      // ...so nothing was served this minute, and a new client must get through
      // (as long as the global hour/day budgets still have room).
      const servedThisHour = heavyClients * RATE_LIMITS.perIp.perHour;

      if (servedThisHour < RATE_LIMITS.global.perHour) {
        expect(await post("192.0.2.77"), "fresh client starved by rejected traffic").toBe(200);
      }
    }),
    { examples: [[3]], numRuns: 30 }
  );
});
