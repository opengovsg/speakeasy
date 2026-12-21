import { CONTENT_LIMITS } from "../src/lib/contentLimits.js";
import { isSingaporeOrUnknownCountry } from "../src/lib/vercelGeo.js";

export const tokenAllowed = (totalHits: number, limit: number): boolean => totalHits <= limit;

export const geoRejected = (country: string | null): country is string =>
  !isSingaporeOrUnknownCountry(country);

export const contentTypeRejected = (method: string, contentType: string | undefined): boolean =>
  method === "POST" && (contentType === undefined || !contentType.includes("application/json"));

export const bodySizeRejected = (contentLength: string | undefined): boolean => {
  if (contentLength === undefined || contentLength.length === 0) {
    return false;
  }

  const size = Math.trunc(Number(contentLength));

  return !Number.isNaN(size) && size > CONTENT_LIMITS.maxBodyBytes;
};

export const earlyRejectStatus = (
  guard: string,
  country: string,
  json: boolean,
  oversized: boolean
): 403 | 413 | 415 | null => {
  if (guard === "geo") {
    return geoRejected(country === "unknown" ? null : country) ? 403 : null;
  }

  if (guard === "contentType") {
    return contentTypeRejected("POST", json ? "application/json" : "text/plain") ? 415 : null;
  }

  if (guard === "bodySize") {
    const length = oversized ? String(CONTENT_LIMITS.maxBodyBytes + 1) : undefined;

    return bodySizeRejected(length) ? 413 : null;
  }

  return null;
};
