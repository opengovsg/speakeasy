/** Two ASCII letters A–Z, matching ISO 3166-1 alpha-2 shape (what Vercel sends). */
const ISO_ALPHA_2 = /^[A-Z]{2}$/;

/**
 * If `val` is a string that trims to that shape, returns it uppercased; otherwise `undefined`.
 * Does not verify the pair is an officially assigned code—only blocks arbitrary / malformed input.
 * Use for e.g. `?country=` on `/geo-access-help` (including when opened from the geo-403 troubleshoot link).
 */
export function coerceOptionalIsoAlpha2(val: unknown): string | undefined {
  if (val == null || typeof val !== "string") {
    return undefined;
  }

  const code = val.trim().toUpperCase();
  if (!ISO_ALPHA_2.test(code)) {
    return undefined;
  }

  return code;
}
