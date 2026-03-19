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
  if (realIp) return realIp;

  const xff = headers.xForwardedFor;
  if (xff) {
    const ips = xff.split(",").map((ip) => ip.trim());
    const last = ips[ips.length - 1];
    return last && last.length > 0 ? last : "anonymous";
  }

  return "anonymous";
}
