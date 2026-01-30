import { useMutation } from "@tanstack/react-query";
import type { GenerateImprovedRequest, GenerateImprovedResponse } from "../lib/types";
import { handleApiError, type ApiError } from "../lib/apiErrors";

const generateImprovedText = async (
  request: GenerateImprovedRequest,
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

  return response.json();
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
