import { describe, test, expect } from "bun:test";
import {
  escapeRegExp,
  extractPlainTextFromHTML,
  getSentences,
  getWords,
  calculateReadability,
  getEducationLevel,
  getTargetLevelName,
  LONG_SENTENCE_WORD_THRESHOLD,
  runAnalysis,
} from "./textAnalysis";

describe("escapeRegExp", () => {
  test("escapes special regex characters", () => {
    expect(escapeRegExp("e.g.")).toBe("e\\.g\\.");
    expect(escapeRegExp("test*")).toBe("test\\*");
    expect(escapeRegExp("(hello)")).toBe("\\(hello\\)");
    expect(escapeRegExp("[a-z]")).toBe("\\[a-z\\]");
  });

  test("leaves regular text unchanged", () => {
    expect(escapeRegExp("hello world")).toBe("hello world");
    expect(escapeRegExp("simple text")).toBe("simple text");
  });
});

describe("extractPlainTextFromHTML", () => {
  test("extracts text from simple HTML", () => {
    const html = "<p>Hello world</p>";
    expect(extractPlainTextFromHTML(html)).toBe("Hello world");
  });

  test("preserves line breaks between block elements", () => {
    const html = "<h2>Travel tips</h2><p>Guidance for citizens</p>";
    expect(extractPlainTextFromHTML(html)).toBe("Travel tips\nGuidance for citizens");
  });

  test("handles BR tags", () => {
    const html = "<p>Line one<br>Line two</p>";
    expect(extractPlainTextFromHTML(html)).toBe("Line one\nLine two");
  });

  test("handles nested elements", () => {
    const html = "<div><p>First paragraph</p><p>Second paragraph</p></div>";
    expect(extractPlainTextFromHTML(html)).toBe("First paragraph\nSecond paragraph");
  });

  test("decodes HTML entities", () => {
    const html = "<p>Tom &amp; Jerry</p>";
    expect(extractPlainTextFromHTML(html)).toBe("Tom & Jerry");
  });

  test("handles multiple consecutive spaces", () => {
    const html = "<p>Hello    world</p>";
    expect(extractPlainTextFromHTML(html)).toBe("Hello world");
  });

  test("limits consecutive line breaks to 2", () => {
    const html = "<p>Para one</p><p></p><p></p><p>Para two</p>";
    const result = extractPlainTextFromHTML(html);
    expect(result.split("\n").length).toBeLessThanOrEqual(3);
  });
});

describe("getSentences", () => {
  test("splits text on periods", () => {
    const text = "First sentence. Second sentence.";
    expect(getSentences(text)).toEqual(["First sentence.", "Second sentence."]);
  });

  test("splits text on question marks", () => {
    const text = "Is this a question? Yes it is.";
    expect(getSentences(text)).toEqual(["Is this a question?", "Yes it is."]);
  });

  test("splits text on exclamation marks", () => {
    const text = "What a day! It was great.";
    expect(getSentences(text)).toEqual(["What a day!", "It was great."]);
  });

  test("handles abbreviations correctly", () => {
    const text = "Dr. Smith went to the U.S. for a conference.";
    expect(getSentences(text)).toEqual(["Dr. Smith went to the U.S. for a conference."]);
  });

  test("handles e.g. and i.e. abbreviations", () => {
    const text = "Use abbreviations, e.g. Dr. or Mr., when appropriate.";
    expect(getSentences(text)).toEqual(["Use abbreviations, e.g. Dr. or Mr., when appropriate."]);
  });

  test("treats headings as separate sentences", () => {
    const text = "Travel tips\nGuidance for citizens is here.";
    expect(getSentences(text)).toEqual(["Travel tips", "Guidance for citizens is here."]);
  });

  test("handles numbered lists", () => {
    const text = "1. What is property tax?";
    expect(getSentences(text)).toEqual(["1. What is property tax?"]);
  });

  test("handles multiple numbered list items", () => {
    const text = "1. First item.\n2. Second item.";
    const sentences = getSentences(text);
    expect(sentences).toContain("1. First item.");
    expect(sentences).toContain("2. Second item.");
  });

  test("filters out separator lines", () => {
    const text = "Real sentence.\n-----\nAnother sentence.";
    const sentences = getSentences(text);
    expect(sentences).not.toContain("-----");
    expect(sentences).toContain("Real sentence.");
    expect(sentences).toContain("Another sentence.");
  });

  test("handles double line breaks as sentence boundaries", () => {
    const text = "First paragraph.\n\nSecond paragraph.";
    expect(getSentences(text)).toEqual(["First paragraph.", "Second paragraph."]);
  });
});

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

describe("calculateReadability", () => {
  test("calculates metrics for simple text", () => {
    const text = "The cat sat on the mat.";
    const metrics = calculateReadability(text);

    expect(metrics.wordCount).toBe(6);
    expect(metrics.sentenceCount).toBe(1);
    expect(metrics.avgWordsPerSentence).toBe(6);
  });

  test("calculates metrics for HTML content", () => {
    const html = "<p>The cat sat on the mat.</p>";
    const metrics = calculateReadability(html);

    expect(metrics.wordCount).toBe(6);
    expect(metrics.sentenceCount).toBe(1);
  });

  test("counts complex words correctly", () => {
    const text = "Understanding comprehensive environmental regulations.";
    const metrics = calculateReadability(text);

    // Words with 3+ syllables are complex
    expect(metrics.complexWords).toBeGreaterThan(0);
  });

  test("identifies long sentences", () => {
    // A sentence with more than 20 words
    const text =
      "This is a very long sentence that contains more than twenty words and should be flagged as a long sentence by the readability analysis system.";
    const metrics = calculateReadability(text);

    expect(metrics.longSentences).toBe(1);
  });

  test("returns grade level as non-negative number", () => {
    const text = "Simple text.";
    const metrics = calculateReadability(text);

    expect(metrics.gradeLevel).toBeGreaterThanOrEqual(0);
  });

  test("returns reading ease between 0 and 100", () => {
    const text = "The cat sat on the mat. It was a nice day.";
    const metrics = calculateReadability(text);

    expect(metrics.readingEase).toBeGreaterThanOrEqual(0);
    expect(metrics.readingEase).toBeLessThanOrEqual(100);
  });

  test("handles empty text gracefully", () => {
    const text = "";
    const metrics = calculateReadability(text);

    expect(metrics.wordCount).toBe(1); // Max with 1 to avoid division by zero
    expect(metrics.sentenceCount).toBe(1);
  });
});

describe("getEducationLevel", () => {
  test("returns Preschool for grade < 1", () => {
    expect(getEducationLevel(0)).toEqual({ level: "Preschool", ageRange: "4-6" });
    expect(getEducationLevel(0.5)).toEqual({ level: "Preschool", ageRange: "4-6" });
  });

  test("returns Primary 1-3 for grades 1-3", () => {
    expect(getEducationLevel(1)).toEqual({ level: "Primary 1-3", ageRange: "7-9" });
    expect(getEducationLevel(2)).toEqual({ level: "Primary 1-3", ageRange: "7-9" });
    expect(getEducationLevel(3)).toEqual({ level: "Primary 1-3", ageRange: "7-9" });
  });

  test("returns Primary 4-6 for grades 4-6", () => {
    expect(getEducationLevel(4)).toEqual({ level: "Primary 4-6", ageRange: "10-12" });
    expect(getEducationLevel(5)).toEqual({ level: "Primary 4-6", ageRange: "10-12" });
    expect(getEducationLevel(6)).toEqual({ level: "Primary 4-6", ageRange: "10-12" });
  });

  test("returns Secondary 1-2 for grades 7-8", () => {
    expect(getEducationLevel(7)).toEqual({ level: "Secondary 1-2", ageRange: "13-14" });
    expect(getEducationLevel(8)).toEqual({ level: "Secondary 1-2", ageRange: "13-14" });
  });

  test("returns Secondary 3-4 for grades 9-10", () => {
    expect(getEducationLevel(9)).toEqual({ level: "Secondary 3-4", ageRange: "15-16" });
    expect(getEducationLevel(10)).toEqual({ level: "Secondary 3-4", ageRange: "15-16" });
  });

  test("returns Pre-University/JC for grades 11-12", () => {
    expect(getEducationLevel(11)).toEqual({ level: "Pre-University/JC", ageRange: "17-18" });
    expect(getEducationLevel(12)).toEqual({ level: "Pre-University/JC", ageRange: "17-18" });
  });

  test("returns University for grades 13+", () => {
    expect(getEducationLevel(13)).toEqual({ level: "University", ageRange: "19+" });
    expect(getEducationLevel(15)).toEqual({ level: "University", ageRange: "19+" });
    expect(getEducationLevel(20)).toEqual({ level: "University", ageRange: "19+" });
  });
});

describe("getTargetLevelName", () => {
  test("returns Primary 1-3 for grades <= 3", () => {
    expect(getTargetLevelName(1)).toBe("Primary 1-3");
    expect(getTargetLevelName(3)).toBe("Primary 1-3");
  });

  test("returns Primary 4-6 for grades 4-6", () => {
    expect(getTargetLevelName(4)).toBe("Primary 4-6");
    expect(getTargetLevelName(6)).toBe("Primary 4-6");
  });

  test("returns Secondary 1-2 for grades 7-8", () => {
    expect(getTargetLevelName(7)).toBe("Secondary 1-2");
    expect(getTargetLevelName(8)).toBe("Secondary 1-2");
  });

  test("returns Secondary 3-4 for grades 9-10", () => {
    expect(getTargetLevelName(9)).toBe("Secondary 3-4");
    expect(getTargetLevelName(10)).toBe("Secondary 3-4");
  });

  test("returns Pre-University/JC for grades 11-12", () => {
    expect(getTargetLevelName(11)).toBe("Pre-University/JC");
    expect(getTargetLevelName(12)).toBe("Pre-University/JC");
  });

  test("returns University for grades 13+", () => {
    expect(getTargetLevelName(13)).toBe("University");
    expect(getTargetLevelName(15)).toBe("University");
  });
});

describe("LONG_SENTENCE_WORD_THRESHOLD", () => {
  test("is 20", () => {
    expect(LONG_SENTENCE_WORD_THRESHOLD).toBe(20);
  });
});

describe("runAnalysis", () => {
  test("returns metrics, detectedAcronyms, and detectedLongSentences", () => {
    const html = "<p>Hello world. This is a short sentence.</p>";
    const result = runAnalysis(html);
    expect(result).toHaveProperty("metrics");
    expect(result).toHaveProperty("detectedAcronyms");
    expect(result).toHaveProperty("detectedLongSentences");
    expect(Array.isArray(result.detectedAcronyms)).toBe(true);
    expect(Array.isArray(result.detectedLongSentences)).toBe(true);
    expect(result.metrics).toHaveProperty("gradeLevel");
    expect(result.metrics).toHaveProperty("readingEase");
    expect(result.metrics).toHaveProperty("wordCount");
    expect(result.metrics).toHaveProperty("sentenceCount");
  });

  test("metrics match calculateReadability for same input", () => {
    const html = "<p>Simple text. Another sentence here.</p>";
    const result = runAnalysis(html);
    const expectedMetrics = calculateReadability(html);
    expect(result.metrics).toEqual(expectedMetrics);
  });

  test("detects long sentences (20+ words)", () => {
    // Same 21-word sentence as calculateReadability "identifies long sentences" test
    const longSentence =
      "This is a very long sentence that contains more than twenty words and should be flagged as a long sentence by the readability analysis system.";
    const html = `<p>${longSentence}</p>`;
    const result = runAnalysis(html);
    expect(result.metrics.longSentences).toBe(1);
    expect(result.detectedLongSentences).toHaveLength(1);
    expect(getWords(result.detectedLongSentences[0]!).length).toBeGreaterThanOrEqual(
      LONG_SENTENCE_WORD_THRESHOLD,
    );
  });

  test("does not flag short sentences as long", () => {
    const html = "<p>Short. Also short. Still short.</p>";
    const result = runAnalysis(html);
    expect(result.detectedLongSentences).toHaveLength(0);
  });

  test("works without domParser (regex fallback)", () => {
    const html = "<p>One sentence here.</p><p>Another there.</p>";
    const result = runAnalysis(html);
    expect(result.metrics.sentenceCount).toBeGreaterThanOrEqual(1);
    expect(result.metrics.wordCount).toBeGreaterThanOrEqual(1);
  });
});
