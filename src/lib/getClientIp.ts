/**
 * Extract client IP from trusted headers.
 * Prefer x-real-ip (set by Vercel); otherwise use the last IP in x-forwarded-for.
 * Never use the first value in x-forwarded-for, as it can be spoofed by the client.
 */
export function getClientIpFromHeaders(headers: {
  xRealIp?: string | null;
  xForwardedFor?: string | null;
}): string {
  const realIp = headers.xRealIp?.trim();

  if (realIp !== undefined && realIp.length > 0) {
    return realIp;
  }

  const xff = headers.xForwardedFor;

  if (xff !== undefined && xff !== null && xff.length > 0) {
    const last = xff
      .split(",")
      .findLast((ip) => ip.trim().length > 0)
      ?.trim();

    return last ?? "anonymous";
  }

  return "anonymous";
}
