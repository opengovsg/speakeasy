import { sileo } from "sileo";
import { z } from "zod";

/**
 * Extended Error interface with optional HTTP status code
 */
export interface ApiError extends Error {
  status?: number;
}

/** JSON body shape for failed API responses (e.g. geo 403, validation). */
const apiErrorBodySchema = z.object({
  error: z.string().optional(),
  troubleshootPath: z.string().optional(),
  detectedCountry: z.string().optional(),
});

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

/**
 * Best-effort parse of a non-OK JSON error body. Unknown or invalid JSON yields `{}`.
 */
export const parseApiErrorBody = async (response: Response): Promise<ApiErrorBody> => {
  try {
    const data: unknown = await response.json();
    const parsed = apiErrorBodySchema.safeParse(data);
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
};

/** 403 from POST /generate-improved when Vercel geo is outside Singapore */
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

export function isGeoAccessApiError(error: ApiError | Error): error is GeoAccessApiError {
  return error instanceof GeoAccessApiError;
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
interface ErrorMessages {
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
  if (isGeoAccessApiError(error)) {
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
