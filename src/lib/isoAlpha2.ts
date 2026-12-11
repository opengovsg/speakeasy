import { Result, Schema } from "effect";

/** Two ASCII letters A–Z, matching ISO 3166-1 alpha-2 shape (what Vercel sends). */
const ISO_ALPHA_2 = /^[A-Z]{2}$/u;

/**
 * If `val` is a string that trims to that shape, returns it uppercased; otherwise `undefined`.
 * Does not verify the pair is an officially assigned code—only blocks arbitrary / malformed input.
 * Use for e.g. `?country=` on `/geo-access-help` (including when opened from the geo-403 troubleshoot link).
 */
export function coerceOptionalIsoAlpha2(
  rawQueryValue: string | string[] | null | undefined
): string | undefined {
  const asString = Schema.decodeUnknownResult(Schema.String)(rawQueryValue);

  if (Result.isFailure(asString)) {
    return undefined;
  }

  const code = asString.success.trim().toUpperCase();

  if (!ISO_ALPHA_2.test(code)) {
    return undefined;
  }

  return code;
}
