import { describe, expect, test } from "bun:test";

import { detectAcronymForm, isAcronym } from "./acronyms";

describe("isAcronym", () => {
  test("returns true for uppercase words of 3 or more characters", () => {
    expect(isAcronym("CPF")).toBe(true);
    expect(isAcronym("MRT")).toBe(true);
    expect(isAcronym("ABC")).toBe(true);
    expect(isAcronym("XYZ")).toBe(true);
  });

  test("returns true for long uppercase words (no 6-character cap)", () => {
    expect(isAcronym("SOMELONGACRONYM")).toBe(true);
    expect(isAcronym("ABCDEFGH")).toBe(true);
  });

  test("returns false for uppercase words shorter than 3 characters", () => {
    expect(isAcronym("AB")).toBe(false);
    expect(isAcronym("A")).toBe(false);
    expect(isAcronym("I")).toBe(false);
  });

  test("returns false for mixed case words even if 3+ chars", () => {
    expect(isAcronym("Cpf")).toBe(false);
    expect(isAcronym("MrT")).toBe(false);
    expect(isAcronym("AbC")).toBe(false);
  });

  test("returns false for lowercase words", () => {
    expect(isAcronym("cpf")).toBe(false);
    expect(isAcronym("mrt")).toBe(false);
  });

  test("returns true for blacklisted acronyms", () => {
    expect(isAcronym("HDB")).toBe(true);
    expect(isAcronym("CPF")).toBe(true);
    expect(isAcronym("LTA")).toBe(true);
    expect(isAcronym("NUS")).toBe(true);
    // Mixed case is not caught by the ALL-CAPS rule.
    expect(isAcronym("CareShield")).toBe(true);
  });

  test("returns false for file types", () => {
    expect(isAcronym("PDF")).toBe(false);
    expect(isAcronym("DOC")).toBe(false);
  });

  test("returns false for units and measurements", () => {
    expect(isAcronym("KG")).toBe(false);
    expect(isAcronym("KM")).toBe(false);
    expect(isAcronym("MB")).toBe(false);
    expect(isAcronym("AM")).toBe(false);
    // Three letters, so the length rule would accept these without the units set.
    expect(isAcronym("PSI")).toBe(false);
    expect(isAcronym("RPM")).toBe(false);
  });

  test("excludes common words when commonWords set is provided", () => {
    const commonWords = new Set(["the", "and", "for", "usa"]);
    expect(isAcronym("THE", commonWords)).toBe(false);
    expect(isAcronym("AND", commonWords)).toBe(false);
    expect(isAcronym("USA", commonWords)).toBe(false);
  });

  test("still detects acronyms not in commonWords", () => {
    const commonWords = new Set(["the", "and"]);
    expect(isAcronym("CPF", commonWords)).toBe(true);
    expect(isAcronym("MRT", commonWords)).toBe(true);
  });

  test("strips non-letter characters before checking (except &)", () => {
    expect(isAcronym("CPF.")).toBe(true);
    expect(isAcronym("(MRT)")).toBe(true);
  });

  // Regression: blacklist entries with digits (e.g. "P1") or internal
  // whitespace (e.g. "Sec 1") were unreachable because the regex strip ran
  // before the lookup.
  describe("blacklist entries with digits/whitespace", () => {
    test("detects P1 (digit-suffixed blacklist entry)", () => {
      expect(isAcronym("P1")).toBe(true);
    });

    test("detects Sec 1 (multi-token blacklist entry) via raw lookup", () => {
      expect(isAcronym("Sec 1")).toBe(true);
    });
  });
});

describe("detectAcronymForm", () => {
  test("returns the cleaned form for standard acronyms", () => {
    expect(detectAcronymForm("CPF")).toBe("CPF");
    expect(detectAcronymForm("(MRT)")).toBe("MRT");
  });

  test("returns null for non-acronyms", () => {
    expect(detectAcronymForm("hello")).toBe(null);
    expect(detectAcronymForm("Cpf")).toBe(null);
  });

  test("returns the raw form when blacklist matches before cleaning", () => {
    expect(detectAcronymForm("P1")).toBe("P1");
    expect(detectAcronymForm("Sec 1")).toBe("Sec 1");
  });

  test("respects commonWords exclusion", () => {
    const commonWords = new Set(["usa"]);
    expect(detectAcronymForm("USA", commonWords)).toBe(null);
  });

  test("respects file type and units exclusion", () => {
    expect(detectAcronymForm("PDF")).toBe(null);
    expect(detectAcronymForm("KG")).toBe(null);
    expect(detectAcronymForm("PSI")).toBe(null);
  });

  test("returns a mixed-case blacklist entry unchanged", () => {
    expect(detectAcronymForm("CareShield")).toBe("CareShield");
  });

  test("matches a mixed-case blacklist entry after stripping punctuation", () => {
    expect(detectAcronymForm("(CareShield).")).toBe("CareShield");
  });

  test("trims surrounding whitespace before the raw blacklist lookup", () => {
    expect(detectAcronymForm("  P1 ")).toBe("P1");
  });
});
