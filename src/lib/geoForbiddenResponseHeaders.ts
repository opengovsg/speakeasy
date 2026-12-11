/** Path + optional `?country=` for geo 403 (see `api/server.ts`); read in `generateImprovedText`. */
export const GEO_403_TROUBLESHOOT_PATH_HEADER = "x-speakeasy-geo-troubleshoot-path";

/** Uppercase ISO code from `countryFromVercelHeader` on geo 403, or `unknown` when that helper returns null. */
export const GEO_403_COUNTRY_HEADER = "x-speakeasy-geo-country";
