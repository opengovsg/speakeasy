import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { isAllowedOrigin } from "./cors";

describe("isAllowedOrigin", () => {
  const originalEnv = process.env.VERCEL_URL;

  beforeEach(() => {
    // Reset VERCEL_URL before each test
    Reflect.deleteProperty(process.env, "VERCEL_URL");
  });

  afterEach(() => {
    // Restore original VERCEL_URL after tests
    if (originalEnv === undefined) {
      Reflect.deleteProperty(process.env, "VERCEL_URL");
    } else {
      process.env.VERCEL_URL = originalEnv;
    }
  });

  describe("localhost origins", () => {
    test("allows localhost with http", () => {
      expect(isAllowedOrigin("http://localhost")).toBe(true);
    });

    test("allows localhost with https", () => {
      expect(isAllowedOrigin("https://localhost")).toBe(true);
    });

    test("allows localhost with any port", () => {
      expect(isAllowedOrigin("http://localhost:3000")).toBe(true);
      expect(isAllowedOrigin("http://localhost:5173")).toBe(true);
      expect(isAllowedOrigin("http://localhost:8080")).toBe(true);
    });

    test("allows 127.0.0.1", () => {
      expect(isAllowedOrigin("http://127.0.0.1")).toBe(true);
      expect(isAllowedOrigin("http://127.0.0.1:3000")).toBe(true);
    });
  });

  describe("production domains", () => {
    test("allows exact production Vercel domain", () => {
      expect(isAllowedOrigin("https://ogp-speakeasy.vercel.app")).toBe(true);
    });

    test("allows custom production domain", () => {
      expect(isAllowedOrigin("https://speakeasy.hack.gov.sg")).toBe(true);
    });

    test("allows production domains with trailing path", () => {
      expect(isAllowedOrigin("https://ogp-speakeasy.vercel.app/")).toBe(true);
      expect(isAllowedOrigin("https://speakeasy.hack.gov.sg/")).toBe(true);
    });
  });

  describe("Vercel preview deployments - commit hash format", () => {
    test("allows commit preview URLs with 9-char hash", () => {
      expect(isAllowedOrigin("https://speakeasy-l86ak9i0h-ogp-limited-releases.vercel.app")).toBe(
        true
      );
    });

    test("allows commit preview URLs with different hashes", () => {
      expect(isAllowedOrigin("https://speakeasy-abc123def-ogp-limited-releases.vercel.app")).toBe(
        true
      );
      expect(isAllowedOrigin("https://speakeasy-123456789-ogp-limited-releases.vercel.app")).toBe(
        true
      );
    });
  });

  describe("Vercel preview deployments - git branch format", () => {
    test("allows branch preview URLs", () => {
      expect(
        isAllowedOrigin("https://speakeasy-git-feat-add-backend-ogp-limited-releases.vercel.app")
      ).toBe(true);
    });

    test("allows branch preview URLs with simple branch names", () => {
      expect(isAllowedOrigin("https://speakeasy-git-main-ogp-limited-releases.vercel.app")).toBe(
        true
      );
      expect(isAllowedOrigin("https://speakeasy-git-develop-ogp-limited-releases.vercel.app")).toBe(
        true
      );
    });

    test("allows branch preview URLs with hyphenated branch names", () => {
      expect(
        isAllowedOrigin("https://speakeasy-git-fix-bug-123-ogp-limited-releases.vercel.app")
      ).toBe(true);
      expect(
        isAllowedOrigin("https://speakeasy-git-feature-new-ui-ogp-limited-releases.vercel.app")
      ).toBe(true);
    });
  });

  describe("VERCEL_URL environment variable", () => {
    test("allows origin matching VERCEL_URL", () => {
      process.env.VERCEL_URL = "custom-deployment.vercel.app";
      expect(isAllowedOrigin("https://custom-deployment.vercel.app")).toBe(true);
    });

    test("does not allow origin when VERCEL_URL is not set", () => {
      Reflect.deleteProperty(process.env, "VERCEL_URL");
      expect(isAllowedOrigin("https://custom-deployment.vercel.app")).toBe(false);
    });

    test("rejects a different host while VERCEL_URL is set", () => {
      process.env.VERCEL_URL = "custom-deployment.vercel.app";
      expect(isAllowedOrigin("https://evil.com")).toBe(false);
      expect(isAllowedOrigin("https://custom-deployment.vercel.app")).toBe(true);
    });
  });

  describe("rejected origins", () => {
    test("rejects origins from different Vercel teams", () => {
      // Different team slug
      expect(isAllowedOrigin("https://speakeasy-abc123def-other-team.vercel.app")).toBe(false);
      expect(isAllowedOrigin("https://speakeasy-git-main-attacker-team.vercel.app")).toBe(false);
    });

    test("rejects origins from different projects", () => {
      expect(
        isAllowedOrigin("https://other-project-abc123def-ogp-limited-releases.vercel.app")
      ).toBe(false);
    });

    test("rejects arbitrary external domains", () => {
      expect(isAllowedOrigin("https://evil.com")).toBe(false);
      expect(isAllowedOrigin("https://attacker.vercel.app")).toBe(false);
      expect(isAllowedOrigin("https://google.com")).toBe(false);
    });

    test("rejects subdomains of production domain", () => {
      expect(isAllowedOrigin("https://sub.ogp-speakeasy.vercel.app")).toBe(false);
      expect(isAllowedOrigin("https://evil.speakeasy.hack2026.gov.sg")).toBe(false);
    });

    test("rejects similar but not matching domains", () => {
      expect(isAllowedOrigin("https://speakeasy.vercel.app")).toBe(false);
      expect(isAllowedOrigin("https://ogp-speakeasy-fake.vercel.app")).toBe(false);
    });

    test("rejects commit hash with wrong length", () => {
      // 8 characters instead of 9
      expect(isAllowedOrigin("https://speakeasy-abc12345-ogp-speakeasy.vercel.app")).toBe(false);
      // 10 characters instead of 9
      expect(isAllowedOrigin("https://speakeasy-abc1234567-ogp-speakeasy.vercel.app")).toBe(false);
    });
  });

  describe("malformed inputs", () => {
    test("rejects invalid URLs", () => {
      expect(isAllowedOrigin("not-a-url")).toBe(false);
      expect(isAllowedOrigin("")).toBe(false);
    });

    test("rejects URLs without protocol", () => {
      expect(isAllowedOrigin("localhost")).toBe(false);
      expect(isAllowedOrigin("ogp-speakeasy.vercel.app")).toBe(false);
    });
  });
});
