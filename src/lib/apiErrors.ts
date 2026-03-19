import { sileo } from "sileo";

/**
 * Extended Error interface with optional HTTP status code
 */
export interface ApiError extends Error {
  status?: number;
}

/**
 * Best-effort parse of a non-OK JSON error body. Unknown or invalid JSON yields `{}`.
 */
export class GeoAccessApiError extends Error implements ApiError {
  readonly status = 403;

  constructor(
    message: string,
    readonly troubleshootPath: string,
    readonly detectedCountry?: string,
  ) {
    super(message);
    this.name = "GeoAccessApiError";
  }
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
type ErrorMessages = Partial<typeof DEFAULT_ERROR_MESSAGES>;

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
    sileo.error({ title: messages.network });
    return;
  }

  // Rate limit
  if (error.status === 429) {
    sileo.warning({ title: messages.rateLimit });
    return;
  }

  // Content too large
  if (error.status === 413) {
    sileo.error({ title: messages.tooLarge });
    return;
  }

  // Validation error - show server's message
  if (error.status === 400) {
    sileo.error({ title: error.message });
    return;
  }

  // Geo restriction (Singapore-only); server points to on-site help page
  if (error instanceof GeoAccessApiError) {
    const query = error.detectedCountry
      ? `?country=${encodeURIComponent(error.detectedCountry)}`
      : "";
    sileo.error({
      title: error.message,
      description: "Open troubleshooting for steps that usually fix this.",
      button: {
        title: "Troubleshooting",
        onClick: () => {
          window.location.assign(`${error.troubleshootPath}${query}`);
        },
      },
    });
    return;
  }

  // Server error
  if (error.status >= 500) {
    sileo.error({ title: messages.server });
    return;
  }

  // Other errors - show server's message
  sileo.error({ title: error.message });
};
