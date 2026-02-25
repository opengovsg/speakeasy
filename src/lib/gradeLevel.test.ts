import { describe, test, expect } from "bun:test";

import { countSyllables, calculateGradeLevel, getTargetLevelDescription } from "./gradeLevel";

describe("countSyllables", () => {
  test("returns 1 for short words (3 letters or less)", () => {
    expect(countSyllables("cat")).toBe(1);
    expect(countSyllables("the")).toBe(1);
    expect(countSyllables("dog")).toBe(1);
    expect(countSyllables("a")).toBe(1);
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

describe("getTargetLevelDescription", () => {
  test("returns primary school description for grade level <= 6", () => {
    expect(getTargetLevelDescription(1)).toBe("Primary school (ages 10-12) - widest reach");
    expect(getTargetLevelDescription(6)).toBe("Primary school (ages 10-12) - widest reach");
  });

  test("returns secondary 1-2 description for grade level 7-8", () => {
    expect(getTargetLevelDescription(7)).toBe("Secondary 1-2 (ages 13-14) - general public");
    expect(getTargetLevelDescription(8)).toBe("Secondary 1-2 (ages 13-14) - general public");
  });

  test("returns secondary 3-4 description for grade level 9-10", () => {
    expect(getTargetLevelDescription(9)).toBe("Secondary 3-4 (ages 15-16)");
    expect(getTargetLevelDescription(10)).toBe("Secondary 3-4 (ages 15-16)");
  });

  test("returns junior college description for grade level 11-12", () => {
    expect(getTargetLevelDescription(11)).toBe("Junior College (ages 17-18)");
    expect(getTargetLevelDescription(12)).toBe("Junior College (ages 17-18)");
  });

  test("returns university description for grade level > 12", () => {
    expect(getTargetLevelDescription(13)).toBe("University level - professionals");
    expect(getTargetLevelDescription(15)).toBe("University level - professionals");
    expect(getTargetLevelDescription(20)).toBe("University level - professionals");
  });

  test("handles boundary values correctly", () => {
    // 6.0 should be primary school
    expect(getTargetLevelDescription(6)).toBe("Primary school (ages 10-12) - widest reach");
    // 6.1 should be secondary 1-2 (since > 6)
    expect(getTargetLevelDescription(6.1)).toBe("Secondary 1-2 (ages 13-14) - general public");
  });

  test("handles decimal grade levels", () => {
    expect(getTargetLevelDescription(5.5)).toBe("Primary school (ages 10-12) - widest reach");
    expect(getTargetLevelDescription(7.5)).toBe("Secondary 1-2 (ages 13-14) - general public");
    expect(getTargetLevelDescription(9.5)).toBe("Secondary 3-4 (ages 15-16)");
    expect(getTargetLevelDescription(11.5)).toBe("Junior College (ages 17-18)");
    expect(getTargetLevelDescription(14.5)).toBe("University level - professionals");
  });
});
