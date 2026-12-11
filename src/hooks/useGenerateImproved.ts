import { Effect, Result, Schema } from "effect";

import { GeoAccessApiError } from "../lib/apiErrors";
import type { ApiError } from "../lib/apiErrors";
import { GEO_403_TROUBLESHOOT_PATH_HEADER } from "../lib/geoForbiddenResponseHeaders";
import { calculateGradeLevel } from "../lib/gradeLevel";
import { extractPlainText } from "../lib/htmlUtils";
import { aiOutputSchema, apiErrorBodySchema } from "../lib/schema";
import type { GenerateImprovedApiRequest, GenerateImprovedResponse } from "../lib/types";

const DEFAULT_GENERATE_ERROR = "Something went wrong. Please try again.";

const unreadableOutput = () => {
  const error = new Error("The improved text could not be read.");
  error.name = "SchemaError";

  return error;
};

/**
 * Geo 403 metadata travels in headers so the JSON body is only `{ error }` like other errors.
 * We still call `response.json()` once for the message—`fetch` does not auto-parse bodies.
 */
async function readGenerateImprovedError(response: Response) {
  const troubleshootPath =
    response.headers.get(GEO_403_TROUBLESHOOT_PATH_HEADER)?.trim() ?? undefined;

  let message = DEFAULT_GENERATE_ERROR;

  try {
    const data: unknown = await response.json();
    const parsed = Schema.decodeUnknownResult(apiErrorBodySchema)(data);

    if (Result.isSuccess(parsed)) {
      const trimmed = parsed.success.error?.trim();

      if (trimmed !== undefined && trimmed.length > 0) {
        message = trimmed;
      }
    }
  } catch {
    // non-JSON body
  }

  return { message, troubleshootPath };
}

export const generateImprovedText = async (
  request: GenerateImprovedApiRequest,
  signal?: AbortSignal
): Promise<GenerateImprovedResponse> =>
  await Effect.runPromise(
    Effect.gen(function* readImproved() {
      const response = yield* Effect.tryPromise({
        catch: (error) => error,
        try: async () =>
          await fetch("/api/generate-improved", {
            body: JSON.stringify(request),
            headers: {
              "Content-Type": "application/json",
            },
            method: "POST",
            signal,
          }),
      });

      if (!response.ok) {
        const { message, troubleshootPath } = yield* Effect.promise(
          async () => await readGenerateImprovedError(response)
        );

        if (
          response.status === 403 &&
          troubleshootPath !== undefined &&
          troubleshootPath.length > 0
        ) {
          return yield* Effect.fail(new GeoAccessApiError(message, troubleshootPath));
        }

        const err = new Error(message) satisfies Error & Pick<ApiError, "message">;

        return yield* Effect.fail(Object.assign(err, { status: response.status }));
      }

      const result = yield* Effect.tryPromise({
        catch: () => unreadableOutput(),
        try: async () => {
          const data: unknown = await response.json();

          return data;
        },
      });

      const output = yield* Schema.decodeUnknownEffect(aiOutputSchema)(result).pipe(
        Effect.mapError(() => unreadableOutput())
      );

      const achievedGradeLevel = calculateGradeLevel(extractPlainText(output.improvedText));

      return {
        achievedGradeLevel,
        changesMade: [...output.changesMade],
        improvedText: output.improvedText,
        replacements: output.replacements.map((item) => ({
          original: item.original,
          replacement: item.replacement,
          type: item.type,
        })),
      };
    })
  );
