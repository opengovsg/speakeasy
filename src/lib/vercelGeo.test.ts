import { describe, expect, test } from "bun:test";

import { countryFromVercelHeader, isSingaporeOrUnknownCountry } from "./vercelGeo";

describe("countryFromVercelHeader", () => {
  test("returns null for undefined, null, and empty", () => {
    expect(countryFromVercelHeader(undefined)).toBeNull();
    expect(countryFromVercelHeader(null)).toBeNull();
    expect(countryFromVercelHeader("")).toBeNull();
    expect(countryFromVercelHeader("   ")).toBeNull();
  });

  test("trims and uppercases ISO code", () => {
    expect(countryFromVercelHeader("sg")).toBe("SG");
    expect(countryFromVercelHeader("  us  ")).toBe("US");
  });
});

describe("isSingaporeOrUnknownCountry", () => {
  test("allows null (unknown / local dev)", () => {
    expect(isSingaporeOrUnknownCountry(null)).toBe(true);
  });

  test("allows an empty string", () => {
    expect(isSingaporeOrUnknownCountry("")).toBe(true);
  });

  test("allows SG", () => {
    expect(isSingaporeOrUnknownCountry("SG")).toBe(true);
  });

  test("disallows other ISO codes", () => {
    expect(isSingaporeOrUnknownCountry("US")).toBe(false);
    expect(isSingaporeOrUnknownCountry("MY")).toBe(false);
  });
});
