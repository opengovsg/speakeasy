import { describe, expect, test } from "bun:test";

import { CONTENT_LIMITS, RATE_LIMITS, generateImprovedRequestSchema } from "./contentLimits";

describe("generateImprovedRequestSchema", () => {
  test("rejects text shorter than the trimmed minimum", () => {
    const padded = `   ${"a".repeat(CONTENT_LIMITS.minChars - 1)}`;

    expect(generateImprovedRequestSchema.safeParse({ htmlText: padded }).success).toBe(false);
  });

  test("accepts text that reaches the trimmed minimum and the max length", () => {
    const padded = `   ${"a".repeat(CONTENT_LIMITS.minChars)}   `;
    const atMax = "a".repeat(CONTENT_LIMITS.maxChars);

    expect(generateImprovedRequestSchema.safeParse({ htmlText: padded }).success).toBe(true);
    expect(generateImprovedRequestSchema.safeParse({ htmlText: atMax }).success).toBe(true);
  });

  test("rejects text one character over the max", () => {
    const over = "a".repeat(CONTENT_LIMITS.maxChars + 1);

    expect(generateImprovedRequestSchema.safeParse({ htmlText: over }).success).toBe(false);
  });
});

describe("rate limit contract", () => {
  test("locks the per-IP and global windows", () => {
    expect(RATE_LIMITS.perIp).toEqual({ perDay: 200, perHour: 100, perMinute: 10 });
    expect(RATE_LIMITS.global).toEqual({ perDay: 1000, perHour: 500, perMinute: 30 });
  });
});
