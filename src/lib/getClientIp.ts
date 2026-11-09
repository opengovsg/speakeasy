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
    const ips = xff.split(",").map((ip) => ip.trim());
    const last = ips.length > 0 ? ips.at(-1) : undefined;

    return last !== undefined && last.length > 0 ? last : "anonymous";
  }

  return "anonymous";
}
