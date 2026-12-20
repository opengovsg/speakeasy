import { describe, expect, test } from "bun:test";

import { Result, Schema, SchemaGetter, SchemaIssue } from "effect";

import { CONTENT_LIMITS } from "./contentLimits";
import {
  aiOutputSchema,
  apiErrorBodySchema,
  envSchema,
  errorInstanceSchema,
  generateImprovedRequestSchema,
  guardrailSchema,
  improvedOutputSchema,
  issueMessage,
  jsonObjectSchema,
  replacementSchema,
  toAiSchema,
} from "./schema";

const decode = <A, I>(schema: Schema.Codec<A, I>) => Schema.decodeUnknownResult(schema);

const REASON_PROPERTY = /"reason":\{[^}]*\}/u;

const failureMessage = <A>(result: Result.Result<A, Schema.SchemaError>): string => {
  if (Result.isSuccess(result)) {
    throw new Error("expected decoding to fail");
  }

  return issueMessage(result.failure);
};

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

  test("rejects REST URLs that only parse as https, or do not parse at all", () => {
    // `new URL` lowercases the scheme, so only the literal prefix check catches this.
    expect(
      failureMessage(decode(envSchema)({ ...valid, KV_REST_API_URL: "HTTPS://example" }))
    ).toContain("Upstash REST API URL");
    expect(failureMessage(decode(envSchema)({ ...valid, KV_REST_API_URL: "https://" }))).toContain(
      "Upstash REST API URL"
    );
  });

  test("names the missing gateway key", () => {
    expect(failureMessage(decode(envSchema)({ ...valid, AI_GATEWAY_API_KEY: "" }))).toBe(
      "AI_GATEWAY_API_KEY is required"
    );
  });

  test("accepts every NODE_ENV value", () => {
    for (const NODE_ENV of ["development", "production", "test"]) {
      const result = decode(envSchema)({ ...valid, NODE_ENV });

      expect(Result.isSuccess(result)).toBe(true);
    }

    expect(Result.isSuccess(decode(envSchema)({ ...valid, NODE_ENV: "staging" }))).toBe(false);
  });
});

describe("replacementSchema", () => {
  test("accepts jargon and acronym replacements only", () => {
    for (const type of ["jargon", "acronym"] as const) {
      const input = { original: "ASAP", replacement: "as soon as possible", type };

      expect(Result.getOrThrow(decode(replacementSchema)(input))).toEqual(input);
    }

    expect(
      Result.isSuccess(
        decode(replacementSchema)({ original: "a", replacement: "b", type: "other" })
      )
    ).toBe(false);
  });
});

describe("apiErrorBodySchema", () => {
  test("keeps a string error and rejects other types", () => {
    expect(Result.getOrThrow(decode(apiErrorBodySchema)({ error: "Rate limited" }))).toEqual({
      error: "Rate limited",
    });
    expect(Result.isSuccess(decode(apiErrorBodySchema)({ error: 1 }))).toBe(false);
  });
});

describe("errorInstanceSchema", () => {
  test("accepts Error instances only", () => {
    expect(Result.isSuccess(decode(errorInstanceSchema)(new Error("boom")))).toBe(true);
    expect(Result.isSuccess(decode(errorInstanceSchema)({ message: "boom" }))).toBe(false);
  });
});

describe("issueMessage", () => {
  test("uses the first union member's message without the path", () => {
    const union = Schema.Union([
      Schema.Struct({ a: Schema.String }),
      Schema.Struct({ b: Schema.Number }),
    ]);

    expect(failureMessage(decode(union)({ a: 1 }))).toBe("Expected string");
  });

  test("formats a union with no members instead of recursing into nothing", () => {
    expect(failureMessage(decode(Schema.Union([]))(1))).toBe("Expected never");
  });

  test("unwraps transformation failures to the innermost issue", () => {
    const failing = Schema.String.pipe(
      Schema.decodeTo(Schema.String, {
        decode: SchemaGetter.fail(
          () => new SchemaIssue.Pointer(["inner"], new SchemaIssue.Forbidden(undefined))
        ),
        encode: SchemaGetter.passthrough(),
      })
    );

    expect(failureMessage(decode(failing)("x"))).toBe("Forbidden operation");
  });

  test("falls back to a generic message when the formatter returns nothing", () => {
    const silent = Schema.String.check(Schema.makeFilter(() => ""));

    expect(failureMessage(decode(silent)("x"))).toBe("Invalid request");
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
    expect(output).toContain("Jargon and acronym replacements");
    expect(guard).toContain("True if the content is legitimate text for readability improvement");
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
