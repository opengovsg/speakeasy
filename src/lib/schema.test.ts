import { describe, expect, test } from "bun:test";

import { Result, Schema } from "effect";

import { CONTENT_LIMITS } from "./contentLimits";
import {
  aiOutputSchema,
  envSchema,
  generateImprovedRequestSchema,
  guardrailSchema,
  improvedOutputSchema,
  issueMessage,
  jsonObjectSchema,
  toAiSchema,
} from "./schema";

const decode = <A, I>(schema: Schema.Codec<A, I>) => Schema.decodeUnknownResult(schema);

const REASON_PROPERTY = /"reason":\{[^}]*\}/u;

describe("generateImprovedRequestSchema", () => {
  test("accepts trimmed content and ignores extra keys", () => {
    const result = decode(generateImprovedRequestSchema)({
      extra: true,
      htmlText: "1234567890",
    });

    expect(Result.isSuccess(result)).toBe(true);

    if (Result.isSuccess(result)) {
      expect(result.success).toEqual({ htmlText: "1234567890" });
    }
  });

  test("reports the length errors callers show in the toast", () => {
    const tooShort = decode(generateImprovedRequestSchema)({ htmlText: "   short   " });

    const tooLong = decode(generateImprovedRequestSchema)({
      htmlText: "x".repeat(CONTENT_LIMITS.maxChars + 1),
    });

    const missing = decode(generateImprovedRequestSchema)({});

    expect(Result.isFailure(tooShort)).toBe(true);
    expect(Result.isFailure(tooLong)).toBe(true);
    expect(Result.isFailure(missing)).toBe(true);

    if (Result.isFailure(tooShort) && Result.isFailure(tooLong) && Result.isFailure(missing)) {
      expect(issueMessage(tooShort.failure)).toBe(
        "Content must be at least 10 characters (after trimming whitespace)"
      );
      expect(issueMessage(tooLong.failure)).toBe("Content must not exceed 50000 characters");
      expect(issueMessage(missing.failure)).toBe("htmlText is required");
      expect(missing.failure.name).toBe("SchemaError");
    }
  });
});

describe("jsonObjectSchema", () => {
  test("rejects JSON values that are not objects", () => {
    expect(Result.isSuccess(decode(jsonObjectSchema)([]))).toBe(false);
    expect(Result.isSuccess(decode(jsonObjectSchema)(null))).toBe(false);
    expect(Result.isSuccess(decode(jsonObjectSchema)({ htmlText: "hello" }))).toBe(true);
  });
});

describe("envSchema", () => {
  const valid = {
    AI_GATEWAY_API_KEY: "key",
    KV_REST_API_TOKEN: "token",
    KV_REST_API_URL: "https://example.upstash.io",
  };

  test("defaults NODE_ENV and accepts an https REST URL", () => {
    const result = decode(envSchema)(valid);

    expect(Result.isSuccess(result)).toBe(true);

    if (Result.isSuccess(result)) {
      expect(result.success.NODE_ENV).toBe("development");
    }
  });

  test("rejects a Redis connection string", () => {
    const result = decode(envSchema)({ ...valid, KV_REST_API_URL: "rediss://example" });

    expect(Result.isFailure(result)).toBe(true);

    if (Result.isFailure(result)) {
      expect(issueMessage(result.failure)).toContain("https://");
      expect(issueMessage(result.failure)).toContain("rediss://");
    }
  });
});

describe("model schemas", () => {
  test("publishes descriptions and enums, and keeps optional reason off null", () => {
    const output = JSON.stringify(
      toAiSchema(aiOutputSchema)["~standard"].jsonSchema.input({ target: "draft-07" })
    );

    const guard = JSON.stringify(
      toAiSchema(guardrailSchema)["~standard"].jsonSchema.input({ target: "draft-07" })
    );

    const reason = REASON_PROPERTY.exec(guard)?.[0] ?? "";

    expect(output).toContain("The improved text with HTML preserved if input was HTML");
    expect(output).toContain("Change types applied (each at most once).");
    expect(output).toContain("sentence_simplified");
    expect(reason).toContain("Brief reason when safe is false");
    expect(reason).not.toContain("null");
  });

  test("rejects a non-finite grade the way the previous number schema did", () => {
    const result = decode(improvedOutputSchema)({
      achievedGradeLevel: Number.NaN,
      changesMade: ["simpler_words"],
      improvedText: "<p>Send the form.</p>",
      replacements: [],
    });

    expect(Result.isFailure(result)).toBe(true);
  });
});
