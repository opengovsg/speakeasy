import { describe, test, expect } from "bun:test";

import { isAcronym } from "./acronyms";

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
});
