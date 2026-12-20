/**
 * Vercel sets x-vercel-ip-country on requests to deployed functions (ISO 3166-1 alpha-2).
 */

export function countryFromVercelHeader(header: string | undefined | null): string | null {
  const raw = header?.trim();

  if (raw === undefined || raw.length === 0) {
    return null;
  }

  return raw.toUpperCase();
}

/** When country is absent (e.g. local dev), do not block. */
export function isSingaporeOrUnknownCountry(country: string | null): country is "SG" | "" | null {
  return country === null || country.length === 0 || country === "SG";
}
