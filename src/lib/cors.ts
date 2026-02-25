/**
 * CORS origin validation utilities.
 */

/** The exact Vercel project name */
const PROJECT_NAME = "speakeasy";

/** The Vercel team slug - prevents other teams from exploiting the API */
const TEAM_SLUG = "ogp-limited-releases";

/** Production Vercel domain */
const PRODUCTION_DOMAIN = "ogp-speakeasy.vercel.app";

/** Custom production domain */
const CUSTOM_DOMAINS = ["speakeasy.hack.gov.sg", "speakeasy.hack2026.gov.sg"];

/**
 * Vercel preview URL patterns with team validation:
 * - speakeasy-<hash>-<team>.vercel.app (commit preview)
 * - speakeasy-git-<branch>-<team>.vercel.app (branch preview)
 *
 * The hash is alphanumeric (a-z0-9), typically 9 characters.
 * IMPORTANT: The team slug is explicitly validated to prevent attackers from
 * creating malicious Vercel projects under different teams that match the pattern.
 */
const VERCEL_PREVIEW_PATTERN = new RegExp(
  `^${PROJECT_NAME}-(?:[a-z0-9]{9}-|git-[a-z0-9-]+-)${TEAM_SLUG}\\.vercel\\.app$`,
);

/**
 * Validates if an origin is allowed to access the API.
 * Allows:
 * - localhost (any port) for development
 * - Exact production domain: ogp-speakeasy.vercel.app
 * - Custom domain: speakeasy.hack2026.gov.sg
 * - Vercel preview deployments matching strict pattern (team-validated)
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

    // Allow exact production domains
    if (hostname === PRODUCTION_DOMAIN || CUSTOM_DOMAINS.includes(hostname)) {
      return true;
    }

    // Allow Vercel preview deployments matching strict pattern (team-validated)
    // This prevents malicious projects from other teams exploiting the API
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
