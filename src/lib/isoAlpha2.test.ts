import { describe, expect, test } from "bun:test";

import { coerceOptionalIsoAlpha2 } from "./isoAlpha2";

describe("coerceOptionalIsoAlpha2", () => {
  test("returns undefined for empty, invalid, or non-alpha-2 values", () => {
    expect(coerceOptionalIsoAlpha2(undefined)).toBeUndefined();
    expect(coerceOptionalIsoAlpha2(null)).toBeUndefined();
    expect(coerceOptionalIsoAlpha2("")).toBeUndefined();
    expect(coerceOptionalIsoAlpha2("   ")).toBeUndefined();
    expect(coerceOptionalIsoAlpha2("CLICK_ME")).toBeUndefined();
    expect(coerceOptionalIsoAlpha2("U")).toBeUndefined();
    expect(coerceOptionalIsoAlpha2("USA")).toBeUndefined();
    expect(coerceOptionalIsoAlpha2("U1")).toBeUndefined();
    expect(coerceOptionalIsoAlpha2("<script>")).toBeUndefined();
  });

  test("trims, uppercases, and accepts two-letter A–Z codes", () => {
    expect(coerceOptionalIsoAlpha2("us")).toBe("US");
    expect(coerceOptionalIsoAlpha2("  sg  ")).toBe("SG");
    expect(coerceOptionalIsoAlpha2("qq")).toBe("QQ");
  });
});
