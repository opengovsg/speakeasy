import { sileo } from "sileo";

/**
 * Extended Error interface with optional HTTP status code
 */
export interface ApiError extends Error {
  status?: number;
}

/**
 * 403 from POST /generate-improved when Vercel geo is outside Singapore.
 * `troubleshootPath` is a same-site path, often `/geo-access-help?country=XX` from the API header.
 */
export class GeoAccessApiError extends Error implements ApiError {
  readonly status = 403;
  readonly troubleshootPath: string;

  constructor(message: string, troubleshootPath: string) {
    super(message);
    this.name = "GeoAccessApiError";
    this.troubleshootPath = troubleshootPath;
  }
}

/**
 * Default error messages for different HTTP status codes
 */
const DEFAULT_ERROR_MESSAGES = {
  network: "Failed to connect to the server. Please check your internet connection.",
  rateLimit: "You're sending too many requests. Please wait a moment and try again.",
  server: "Our service is temporarily unavailable. Please try again later.",
  tooLarge: "Your content is too large. Please reduce the size and try again.",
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
  if (error.status === undefined) {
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

  // Geo restriction (Singapore-only); server sends full troubleshoot URL path in header
  if (error instanceof GeoAccessApiError) {
    sileo.error({
      button: {
        onClick: () => {
          window.location.assign(error.troubleshootPath);
        },
        title: "Troubleshooting",
      },
      description: "Open troubleshooting for steps that usually fix this.",
      title: error.message,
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
