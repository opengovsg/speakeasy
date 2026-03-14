import { describe, test, expect } from "bun:test";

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
});
