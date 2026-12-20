import { describe, expect, test } from "bun:test";

import { calculateGradeLevel, countSyllables } from "./gradeLevel";

describe("countSyllables", () => {
  test("returns 1 for short words (3 letters or less)", () => {
    expect(countSyllables("cat")).toBe(1);
    expect(countSyllables("the")).toBe(1);
    expect(countSyllables("dog")).toBe(1);
    expect(countSyllables("a")).toBe(1);
    // Vowel groups in "aba" would score 2 without the 3-letter early return.
    expect(countSyllables("aba")).toBe(1);
  });

  test("counts vowel groups for longer words", () => {
    expect(countSyllables("hello")).toBe(2);
    expect(countSyllables("beautiful")).toBe(3);
    expect(countSyllables("education")).toBe(4);
  });

  test("handles silent e at end of words", () => {
    expect(countSyllables("make")).toBe(1);
    expect(countSyllables("time")).toBe(1);
    expect(countSyllables("home")).toBe(1);
  });

  test("handles -le endings correctly", () => {
    expect(countSyllables("table")).toBe(2);
    expect(countSyllables("simple")).toBe(2);
    expect(countSyllables("apple")).toBe(2);
  });

  test("strips non-alphabetic characters", () => {
    expect(countSyllables("hello!")).toBe(2);
    expect(countSyllables("world,")).toBe(1);
    expect(countSyllables("123abc")).toBe(1);
  });

  test("returns 1 for longer words with no vowels", () => {
    expect(countSyllables("brrr")).toBe(1);
  });

  test("only adds the -le syllable after a consonant", () => {
    // "whole": the letter before "le" is a vowel, so the silent e is not restored.
    expect(countSyllables("whole")).toBe(1);
    expect(countSyllables("hustle")).toBe(2);
  });

  test("returns at least 1 syllable for any word", () => {
    expect(countSyllables("rhythm")).toBeGreaterThanOrEqual(1);
    expect(countSyllables("gym")).toBeGreaterThanOrEqual(1);
  });

  test("handles complex multisyllabic words", () => {
    expect(countSyllables("university")).toBeGreaterThanOrEqual(4);
    expect(countSyllables("communication")).toBeGreaterThanOrEqual(4);
    expect(countSyllables("responsibility")).toBeGreaterThanOrEqual(5);
  });
});

describe("calculateGradeLevel", () => {
  test("returns 0 for empty text", () => {
    expect(calculateGradeLevel("")).toBe(0);
  });

  test("returns 0 for text with no sentences", () => {
    expect(calculateGradeLevel("   ")).toBe(0);
  });

  test("returns 0 for text with no words", () => {
    expect(calculateGradeLevel("...")).toBe(0);
  });

  test("calculates grade level from sentence length and syllables", () => {
    const nineteen =
      "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen.";

    const twenty = `${nineteen.slice(0, -1)} twenty.`;

    expect(calculateGradeLevel(`${nineteen} ${twenty}`)).toBe(11.4);
  });

  test("counts a trailing sentence without end punctuation", () => {
    expect(calculateGradeLevel("The committee approved it. Residents may apply")).toBe(7.7);
  });

  test("ignores surrounding whitespace when counting words and sentences", () => {
    expect(calculateGradeLevel("  The committee approved the plan.")).toBe(5.2);
    expect(calculateGradeLevel("The committee approved the plan. ")).toBe(5.2);
  });

  test("calculates grade level for simple text", () => {
    const simpleText = "The cat sat on the mat.";
    const gradeLevel = calculateGradeLevel(simpleText);
    // Simple text should have a low grade level
    expect(gradeLevel).toBeGreaterThanOrEqual(0);
    expect(gradeLevel).toBeLessThan(6);
  });

  test("calculates higher grade level for complex text", () => {
    const complexText =
      "The implementation of comprehensive environmental regulations necessitates substantial governmental oversight and administrative coordination.";

    const gradeLevel = calculateGradeLevel(complexText);
    // Complex text should have a higher grade level
    expect(gradeLevel).toBeGreaterThan(10);
  });

  test("handles multiple sentences", () => {
    const text = "This is sentence one. This is sentence two. This is sentence three.";
    const gradeLevel = calculateGradeLevel(text);
    expect(gradeLevel).toBeGreaterThanOrEqual(0);
  });

  test("handles question marks as sentence boundaries", () => {
    const text = "Is this a question? Yes, it is.";
    const gradeLevel = calculateGradeLevel(text);
    expect(gradeLevel).toBeGreaterThanOrEqual(0);
  });

  test("handles exclamation marks as sentence boundaries", () => {
    const text = "What a day! It was great.";
    const gradeLevel = calculateGradeLevel(text);
    expect(gradeLevel).toBeGreaterThanOrEqual(0);
  });

  test("returns a number rounded to one decimal place", () => {
    const text = "The quick brown fox jumps over the lazy dog.";
    const gradeLevel = calculateGradeLevel(text);
    const decimalPlaces = (gradeLevel.toString().split(".")[1] || "").length;
    expect(decimalPlaces).toBeLessThanOrEqual(1);
  });

  test("never returns negative grade level", () => {
    const verySimpleText = "Hi. Yes. No.";
    const gradeLevel = calculateGradeLevel(verySimpleText);
    expect(gradeLevel).toBeGreaterThanOrEqual(0);
  });

  test("longer sentences increase grade level", () => {
    const shortSentences = "Short. Simple. Words.";

    const longSentence =
      "This is a much longer sentence that contains many more words and should result in a higher grade level calculation.";

    const shortGrade = calculateGradeLevel(shortSentences);
    const longGrade = calculateGradeLevel(longSentence);

    expect(longGrade).toBeGreaterThan(shortGrade);
  });

  test("complex words increase grade level", () => {
    const simpleWords = "The cat sat on the mat.";
    const complexWords = "The implementation necessitates comprehensive evaluation.";

    const simpleGrade = calculateGradeLevel(simpleWords);
    const complexGrade = calculateGradeLevel(complexWords);

    expect(complexGrade).toBeGreaterThan(simpleGrade);
  });
});
