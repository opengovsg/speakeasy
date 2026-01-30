/**
 * CORS origin validation utilities.
 */

/** The exact Vercel project name (not a prefix) */
const PROJECT_NAME = "speakeasy";

/**
 * Vercel preview URL patterns:
 * - speakeasy-<hash>-<team>.vercel.app (commit preview)
 * - speakeasy-git-<branch>-<team>.vercel.app (branch preview)
 *
 * The hash is alphanumeric (a-z0-9), typically 9 characters.
 * This regex ensures the project name is followed by a hyphen and valid Vercel suffixes,
 * preventing malicious projects like "speakeasy-malicious" from matching.
 */
const VERCEL_PREVIEW_PATTERN = new RegExp(
  `^${PROJECT_NAME}-(?:[a-z0-9]{9}-|git-[a-z0-9-]+-)[a-z0-9-]+\\.vercel\\.app$`,
);

/**
 * Validates if an origin is allowed to access the API.
 * Allows:
 * - localhost (any port) for development
 * - Exact production domain: speakeasy.vercel.app
 * - Vercel preview deployments matching strict pattern
 * - The current Vercel deployment URL (via VERCEL_URL env var)
 *
 * @param origin - The origin URL to validate
 * @returns true if the origin is allowed, false otherwise
 */
export const isAllowedOrigin = (origin: string): boolean => {
  try {
    const url = new URL(origin);
    const hostname = url.hostname;

    // Allow localhost for development
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return true;
    }

    // Allow exact production domain
    if (hostname === `${PROJECT_NAME}.vercel.app`) {
      return true;
    }

    // Allow Vercel preview deployments matching strict pattern
    // This prevents malicious projects like "speakeasy-malicious.vercel.app"
    if (VERCEL_PREVIEW_PATTERN.test(hostname)) {
      return true;
    }

    // Allow the exact current Vercel deployment URL (fallback for edge cases)
    const vercelUrl = process.env.VERCEL_URL;
    if (vercelUrl && hostname === vercelUrl) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
};
