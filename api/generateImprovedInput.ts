import { Data, Effect, Result, Schema } from "effect";
import type { Context } from "hono";

import { CONTENT_LIMITS } from "../src/lib/contentLimits.js";
import {
  generateImprovedRequestSchema,
  issueMessage,
  jsonObjectSchema,
} from "../src/lib/schema.js";
import { readRequestBodyText } from "./requestBody.js";
import {
  buildFullRequestFromHtmlText,
  plainTextForSecurity,
  runSecurityPreflight,
} from "./securityPreflight.js";

export const GENERATE_FAILED = "Failed to generate improved version. Please try again later.";

export class HttpError extends Data.TaggedError("HttpError")<{
  readonly cause?: unknown;
  readonly message: string;
  readonly status: 400 | 413 | 500;
}> {}

const INVALID_JSON =
  'Invalid JSON. Request body must be valid JSON with an htmlText field (e.g. {"htmlText": "Your content here"}).';

const INVALID_JSON_OBJECT =
  'Invalid JSON. Request body must be a JSON object with an htmlText field (e.g. {"htmlText": "Your content here"}).';

export const prepareGenerateImprovedInput = (c: Context) =>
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
    const plainText = plainTextForSecurity(parseResult.success.htmlText);
    const securityError = runSecurityPreflight(parseResult.success.htmlText, plainText);

    if (securityError !== null) {
      return yield* new HttpError({ message: securityError, status: 400 });
    }

    return { fullRequest, plainText };
  });
