import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import { GeoAccessApiError, handleApiError } from "../lib/apiErrors";
import type { ApiError } from "../lib/apiErrors";
import { CHANGE_TYPE_VALUES } from "../lib/changeTypes";
import { GEO_403_TROUBLESHOOT_PATH_HEADER } from "../lib/geoForbiddenResponseHeaders";
import { calculateGradeLevel } from "../lib/gradeLevel";
import { extractPlainText } from "../lib/htmlUtils";
import type { GenerateImprovedApiRequest, GenerateImprovedResponse } from "../lib/types";

/** Schema for the /generate-improved API response (AI object only; client adds achievedGradeLevel). */
const improveResponseSchema = z.object({
  changesMade: z.array(z.enum(CHANGE_TYPE_VALUES)),
  improvedText: z.string(),
  replacements: z.array(
    z.object({
      original: z.string(),
      replacement: z.string(),
      type: z.enum(["jargon", "acronym"]),
    })
  ),
});

const DEFAULT_GENERATE_ERROR = "Something went wrong. Please try again.";

const apiErrorBodySchema = z.object({
  error: z.string().optional(),
});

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

    const parsed = apiErrorBodySchema.safeParse(data);

    if (parsed.success) {
      const trimmed = parsed.data.error?.trim();

      if (trimmed !== undefined && trimmed.length > 0) {
        message = trimmed;
      }
    }
  } catch {
    // non-JSON body
  }

  return { message, troubleshootPath };
}

const generateImprovedText = async (
  request: GenerateImprovedApiRequest
): Promise<GenerateImprovedResponse> => {
  const response = await fetch("/api/generate-improved", {
    body: JSON.stringify(request),
    headers: {
      "Content-Type": "application/json",
    },
    method: "POST",
  });

  if (!response.ok) {
    const { message, troubleshootPath } = await readGenerateImprovedError(response);

    if (response.status === 403 && troubleshootPath !== undefined && troubleshootPath.length > 0) {
      throw new GeoAccessApiError(message, troubleshootPath);
    }

    const err = new Error(message) satisfies Error & Pick<ApiError, "message">;
    const apiError: ApiError = Object.assign(err, { status: response.status });
    throw apiError;
  }

  const result: unknown = await response.json();
  const output = improveResponseSchema.parse(result);
  const achievedGradeLevel = calculateGradeLevel(extractPlainText(output.improvedText));

  return {
    achievedGradeLevel,
    changesMade: output.changesMade,
    improvedText: output.improvedText,
    replacements: output.replacements,
  };
};

export const useGenerateImproved = () =>
  useMutation({
    mutationFn: generateImprovedText,
    onError: (error: ApiError) => {
      handleApiError(error, {
        tooLarge: "Your text is too long. Please shorten it and try again.",
      });
    },
  });
