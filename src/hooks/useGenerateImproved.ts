import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import type { GenerateImprovedApiRequest, GenerateImprovedResponse } from "../lib/types";

import { GeoAccessApiError, handleApiError, type ApiError } from "../lib/apiErrors";
import {
  GEO_403_DETECTED_COUNTRY_HEADER,
  GEO_403_TROUBLESHOOT_PATH_HEADER,
} from "../lib/geoForbiddenResponseHeaders";
import { coerceOptionalIsoAlpha2 } from "../lib/isoAlpha2";
import { CHANGE_TYPE_VALUES } from "../lib/changeTypes";
import { calculateGradeLevel } from "../lib/gradeLevel";
import { extractPlainText } from "../lib/htmlUtils";

/** Schema for the /generate-improved API response (AI object only; client adds achievedGradeLevel). */
const improveResponseSchema = z.object({
  improvedText: z.string(),
  changesMade: z.array(z.enum(CHANGE_TYPE_VALUES)),
  replacements: z.array(
    z.object({
      type: z.enum(["jargon", "acronym"]),
      original: z.string(),
      replacement: z.string(),
    }),
  ),
});

const DEFAULT_GENERATE_ERROR = "Something went wrong. Please try again.";

/**
 * Geo 403 metadata travels in headers so the JSON body is only `{ error }` like other errors.
 * We still call `response.json()` once for the message—`fetch` does not auto-parse bodies.
 */
async function readGenerateImprovedError(response: Response) {
  const troubleshootPath =
    response.headers.get(GEO_403_TROUBLESHOOT_PATH_HEADER)?.trim() || undefined;
  const detectedCountry = coerceOptionalIsoAlpha2(
    response.headers.get(GEO_403_DETECTED_COUNTRY_HEADER),
  );

  let message = DEFAULT_GENERATE_ERROR;
  try {
    const data: unknown = await response.json();
    if (data !== null && typeof data === "object" && !Array.isArray(data)) {
      const err = (data as { error?: unknown }).error;
      if (typeof err === "string" && err.trim()) {
        message = err.trim();
      }
    }
  } catch {
    // non-JSON body
  }

  return { message, troubleshootPath, detectedCountry };
}

const generateImprovedText = async (
  request: GenerateImprovedApiRequest,
): Promise<GenerateImprovedResponse> => {
  const response = await fetch("/api/generate-improved", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const { message, troubleshootPath, detectedCountry } = await readGenerateImprovedError(response);
    if (response.status === 403 && troubleshootPath) {
      throw new GeoAccessApiError(message, troubleshootPath, detectedCountry);
    }
    const err = new Error(message) as ApiError;
    err.status = response.status;
    throw err;
  }

  const result = await response.json();
  const output = improveResponseSchema.parse(result);
  const achievedGradeLevel = calculateGradeLevel(extractPlainText(output.improvedText));
  return {
    improvedText: output.improvedText,
    changesMade: output.changesMade,
    replacements: output.replacements,
    achievedGradeLevel,
  };
};

export const useGenerateImproved = () => {
  return useMutation({
    mutationFn: generateImprovedText,
    onError: (error: ApiError) => {
      handleApiError(error, {
        tooLarge: "Your text is too long. Please shorten it and try again.",
      });
    },
  });
};
