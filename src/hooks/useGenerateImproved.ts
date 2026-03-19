import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import type { GenerateImprovedApiRequest, GenerateImprovedResponse } from "../lib/types";

import {
  GeoAccessApiError,
  handleApiError,
  parseApiErrorBody,
  type ApiError,
} from "../lib/apiErrors";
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
    const body = await parseApiErrorBody(response);
    const errorMessage =
      body.error?.trim() || "Something went wrong. Please try again.";

    if (response.status === 403 && body.troubleshootPath) {
      throw new GeoAccessApiError(
        errorMessage,
        body.troubleshootPath,
        body.detectedCountry,
      );
    }
    const err = new Error(errorMessage) as ApiError;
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
