import { describe, test, expect } from "bun:test";

import { extractPlainText } from "../lib/htmlUtils";
import { getWords } from "../utils/textAnalysis";
import { MIN_WORDS } from "./validation";

describe("validation constants", () => {
  describe("MIN_WORDS", () => {
    test("MIN_WORDS is 10", () => {
      expect(MIN_WORDS).toBe(10);
    });
  });

  describe("getWords", () => {
    test("word-count rule rejects fewer than MIN_WORDS (plain text)", () => {
      const nineWords = "one two three four five six seven eight nine";
      expect(getWords(nineWords).length).toBe(9);
      expect(getWords(nineWords).length >= MIN_WORDS).toBe(false);
    });

    test("word-count rule accepts exactly MIN_WORDS (plain text)", () => {
      const tenWords = "one two three four five six seven eight nine ten";
      expect(getWords(tenWords).length).toBe(10);
      expect(getWords(tenWords).length >= MIN_WORDS).toBe(true);
    });

    test("word-count rule accepts more than MIN_WORDS (plain text)", () => {
      const elevenWords = "one two three four five six seven eight nine ten eleven";
      expect(getWords(elevenWords).length).toBe(11);
      expect(getWords(elevenWords).length >= MIN_WORDS).toBe(true);
    });

    test("word-count rule rejects fewer than MIN_WORDS when using extractPlainText (HTML)", () => {
      const htmlWithNineWords = "<p>one two three four five six seven eight nine</p>";
      const plain = extractPlainText(htmlWithNineWords);
      expect(getWords(plain).length).toBe(9);
      expect(getWords(plain).length >= MIN_WORDS).toBe(false);
    });

    test("word-count rule accepts MIN_WORDS when using extractPlainText (HTML)", () => {
      const htmlWithTenWords = "<p>one two three four five six seven eight nine ten</p>";
      const plain = extractPlainText(htmlWithTenWords);
      expect(getWords(plain).length).toBe(10);
      expect(getWords(plain).length >= MIN_WORDS).toBe(true);
    });
  });
});
