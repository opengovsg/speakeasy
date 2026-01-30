import { toast } from "sonner";

/**
 * Extended Error interface with optional HTTP status code
 */
export interface ApiError extends Error {
  status?: number;
}

/**
 * Default error messages for different HTTP status codes
 */
const DEFAULT_ERROR_MESSAGES = {
  rateLimit: "You're sending too many requests. Please wait a moment and try again.",
  tooLarge: "Your content is too large. Please reduce the size and try again.",
  server: "Our service is temporarily unavailable. Please try again later.",
  network: "Failed to connect to the server. Please check your internet connection.",
};

/**
 * Custom error messages that can override defaults
 */
export interface ErrorMessages {
  rateLimit?: string;
  tooLarge?: string;
  server?: string;
  network?: string;
}

/**
 * Handles API errors and shows appropriate toast notifications
 *
 * @param error - The error object (should have `status` and `message` properties)
 * @param customMessages - Optional custom messages to override defaults
 *
 * @example
 * ```ts
 * useMutation({
 *   mutationFn: myApiCall,
 *   onError: (error) => handleApiError(error, {
 *     tooLarge: "Your text is too long. Please shorten it.",
 *   }),
 * });
 * ```
 */
export const handleApiError = (error: ApiError, customMessages?: ErrorMessages): void => {
  const messages = { ...DEFAULT_ERROR_MESSAGES, ...customMessages };

  // Network error (no status code)
  if (!error.status) {
    toast.error(messages.network);
    return;
  }

  // Rate limit
  if (error.status === 429) {
    toast.warning(messages.rateLimit);
    return;
  }

  // Content too large
  if (error.status === 413) {
    toast.error(messages.tooLarge);
    return;
  }

  // Validation error - show server's message
  if (error.status === 400) {
    toast.error(error.message);
    return;
  }

  // Server error
  if (error.status >= 500) {
    toast.error(messages.server);
    return;
  }

  // Other errors - show server's message
  toast.error(error.message);
};
