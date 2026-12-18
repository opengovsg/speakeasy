import { afterEach, describe, expect, mock, test } from "bun:test";

import { Effect } from "effect";

import { CONTENT_LIMITS, RATE_LIMITS } from "../src/lib/contentLimits";

process.env.AI_GATEWAY_API_KEY = "test-key";

process.env.KV_REST_API_TOKEN = "test-token";

process.env.KV_REST_API_URL = "https://example.upstash.io";

process.env.NODE_ENV = "test";

const hits = new Map<string, number>();

void mock.module("../src/lib/aiGateway.ts", () => ({
  generateStructured: () =>
    Effect.succeed({
      changesMade: [],
      improvedText: "Please shorten this sentence.",
      replacements: [],
      safe: true,
    }),
}));

void mock.module("../src/lib/aiGateway.js", () => ({
  generateStructured: () =>
    Effect.succeed({
      changesMade: [],
      improvedText: "Please shorten this sentence.",
      replacements: [],
      safe: true,
    }),
}));

void mock.module("../src/lib/redis.ts", () => ({
  createStore: (prefix: string) => ({
    decrement: () => {
      // Tests only inspect increments.
    },
    increment: (key: string) => {
      const namespaced = `${prefix}${key}`;
      const totalHits = (hits.get(namespaced) ?? 0) + 1;
      hits.set(namespaced, totalHits);

      return { resetTime: new Date(Date.now() + 60_000), totalHits };
    },
    localKeys: true,
    prefix,
    resetKey: (key: string) => {
      hits.delete(`${prefix}${key}`);
    },
  }),
}));

void mock.module("../src/lib/redis.js", () => ({
  createStore: (prefix: string) => ({
    decrement: () => {
      // Tests only inspect increments.
    },
    increment: (key: string) => {
      const namespaced = `${prefix}${key}`;
      const totalHits = (hits.get(namespaced) ?? 0) + 1;
      hits.set(namespaced, totalHits);

      return { resetTime: new Date(Date.now() + 60_000), totalHits };
    },
    localKeys: true,
    prefix,
    resetKey: (key: string) => {
      hits.delete(`${prefix}${key}`);
    },
  }),
}));

const { app } = await import("./server");

const postGenerate = async (ip: string, body: string, contentLength?: string) =>
  await app.request("/api/generate-improved", {
    body,
    headers: {
      "content-length": contentLength ?? String(new TextEncoder().encode(body).length),
      "content-type": "application/json",
      "x-real-ip": ip,
    },
    method: "POST",
  });

afterEach(() => {
  hits.clear();
});

describe("generate-improved middleware order", () => {
  test("does not count an oversized body against the rate limit", async () => {
    const response = await postGenerate(
      "203.0.113.10",
      JSON.stringify({ htmlText: "Please shorten this sentence." }),
      String(CONTENT_LIMITS.maxBodyBytes + 1)
    );

    expect(response.status).toBe(413);
    expect(hits.size).toBe(0);
  });

  test("does not count a per-minute rejection against the hourly window", async () => {
    const body = JSON.stringify({ htmlText: "Please shorten this sentence." });
    const ip = "203.0.113.11";

    for (let index = 0; index < RATE_LIMITS.perIp.perMinute; index += 1) {
      // Sequential posts are required: each request must observe the previous count.
      // oxlint-disable-next-line no-await-in-loop
      await postGenerate(ip, body);
    }

    const rejected = await postGenerate(ip, body);

    expect(rejected.status).toBe(429);
    expect(hits.get(`rl:ip:hour:${ip}`)).toBe(RATE_LIMITS.perIp.perMinute);
    expect(hits.get("rl:global:hour:global")).toBe(RATE_LIMITS.perIp.perMinute);
  });
});
