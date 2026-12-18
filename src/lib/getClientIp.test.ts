import { describe, expect, test } from "bun:test";

import { getClientIpFromHeaders } from "./getClientIp";

describe("getClientIpFromHeaders", () => {
  test("returns x-real-ip when present", () => {
    expect(getClientIpFromHeaders({ xForwardedFor: "1.2.3.4", xRealIp: "203.0.113.42" })).toBe(
      "203.0.113.42"
    );
  });

  test("trims x-real-ip", () => {
    expect(getClientIpFromHeaders({ xRealIp: "  203.0.113.42  " })).toBe("203.0.113.42");
  });

  test("returns last IP in x-forwarded-for when x-real-ip is missing", () => {
    // Typical chain: client, proxy1, proxy2, real client (Vercel appends real IP last)
    expect(
      getClientIpFromHeaders({
        xForwardedFor: "192.168.1.1, 10.0.0.1, 203.0.113.42",
      })
    ).toBe("203.0.113.42");
  });

  test("returns only IP when x-forwarded-for has single value", () => {
    expect(getClientIpFromHeaders({ xForwardedFor: "203.0.113.42" })).toBe("203.0.113.42");
  });

  test("trims IPs in x-forwarded-for", () => {
    expect(
      getClientIpFromHeaders({
        xForwardedFor: " 192.168.1.1 ,  203.0.113.42 ",
      })
    ).toBe("203.0.113.42");
  });

  test("returns anonymous when no headers", () => {
    expect(getClientIpFromHeaders({})).toBe("anonymous");
  });

  test("returns anonymous when both headers empty string", () => {
    expect(getClientIpFromHeaders({ xForwardedFor: "", xRealIp: "" })).toBe("anonymous");
  });

  test("returns anonymous when x-forwarded-for is only commas/whitespace", () => {
    expect(getClientIpFromHeaders({ xForwardedFor: "  ,  ,  " })).toBe("anonymous");
  });

  test("ignores a trailing comma in x-forwarded-for", () => {
    expect(getClientIpFromHeaders({ xForwardedFor: "1.2.3.4, " })).toBe("1.2.3.4");
  });

  test("x-real-ip takes precedence over x-forwarded-for", () => {
    expect(
      getClientIpFromHeaders({
        xForwardedFor: "spoofed.ip.1, 203.0.113.42",
        xRealIp: "198.51.100.1",
      })
    ).toBe("198.51.100.1");
  });
});
