/**
 * Vercel sets x-vercel-ip-country on requests to deployed functions (ISO 3166-1 alpha-2).
 */

export function countryFromVercelHeader(header: string | undefined | null): string | null {
  const raw = header?.trim();
  return raw ? raw.toUpperCase() : null;
}

/** When country is absent (e.g. local dev), do not block. */
export function isSingaporeOrUnknownCountry(country: string | null): boolean {
  return !country || country === "SG";
}
