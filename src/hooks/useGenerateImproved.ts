import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import type { GenerateImprovedApiRequest, GenerateImprovedResponse } from "../lib/types";

import { handleApiError, type ApiError } from "../lib/apiErrors";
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
    // Try to parse error message from response
    let errorMessage = "Something went wrong. Please try again.";
    try {
      const errorData = await response.json();
      if (errorData.error) {
        errorMessage = errorData.error;
      }
    } catch {
      // If we can't parse the error response, use status-based messages
    }

    const error = new Error(errorMessage) as ApiError;
    error.status = response.status;
    throw error;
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
