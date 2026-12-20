import { describe, expect, test } from "bun:test";

import { getWords } from "./getWords";

describe("getWords", () => {
  test("splits text on whitespace", () => {
    const text = "Hello world";
    expect(getWords(text)).toEqual(["Hello", "world"]);
  });

  test("handles multiple spaces", () => {
    const text = "Hello    world";
    expect(getWords(text)).toEqual(["Hello", "world"]);
  });

  test("strips trailing punctuation", () => {
    const text = "Hello, world!";
    expect(getWords(text)).toEqual(["Hello", "world"]);
  });

  test("strips repeated trailing punctuation", () => {
    expect(getWords("Really?! Wait...")).toEqual(["Really", "Wait"]);
  });

  test("keeps words with leading punctuation", () => {
    expect(getWords("...and ,so")).toEqual(["...and", ",so"]);
  });

  test("keeps words that start or end with a bullet symbol", () => {
    expect(getWords("C++ -flag *note")).toEqual(["C++", "-flag", "*note"]);
  });

  test("preserves hyphenated words", () => {
    const text = "cost-of-living adjustment";
    expect(getWords(text)).toEqual(["cost-of-living", "adjustment"]);
  });

  test("keeps numbers including years", () => {
    const text = "Budget 2025";
    expect(getWords(text)).toEqual(["Budget", "2025"]);
  });

  test("keeps decimal numbers", () => {
    const text = "The rate is 3.5 percent";
    expect(getWords(text)).toEqual(["The", "rate", "is", "3.5", "percent"]);
  });

  test("filters out bullet symbols", () => {
    const text = "• First item";
    expect(getWords(text)).toEqual(["First", "item"]);
  });

  test("handles newlines", () => {
    const text = "Travel tips\nGuidance here";
    expect(getWords(text)).toEqual(["Travel", "tips", "Guidance", "here"]);
  });

  // Regression: list markers were leaking through as bare digits/letters
  // ("1." -> "1") and inflating word count, skewing Flesch-Kincaid grade.
  describe("list markers", () => {
    test("excludes numeric list marker at start of phrase", () => {
      expect(getWords("1. Property tax")).toEqual(["Property", "tax"]);
    });

    test("excludes multi-digit list markers", () => {
      expect(getWords("23. Property tax")).toEqual(["Property", "tax"]);
    });

    test("excludes lettered list markers", () => {
      expect(getWords("a. First option")).toEqual(["First", "option"]);
      expect(getWords("B. Second option")).toEqual(["Second", "option"]);
    });

    test("still keeps year-like numbers (4+ digits)", () => {
      expect(getWords("Budget 2025")).toEqual(["Budget", "2025"]);
    });

    test("still keeps decimal numbers", () => {
      expect(getWords("The rate is 3.5 percent")).toEqual(["The", "rate", "is", "3.5", "percent"]);
    });

    test("excludes markers across multi-line numbered lists", () => {
      const text = "1. First item\n2. Second item\n3. Third item";
      expect(getWords(text)).toEqual(["First", "item", "Second", "item", "Third", "item"]);
    });
  });
});
