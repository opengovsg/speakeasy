// @vitest-environment happy-dom
import { describe, expect, test } from "bun:test";

import { getWords } from "./getWords";
import {
  calculateReadability,
  escapeRegExp,
  extractPlainTextFromHTML,
  getEducationLevel,
  getSentences,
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
    expect(result).toBe("Para one\n\nPara two");
  });

  test("handles self-closing BR tags with whitespace", () => {
    expect(extractPlainTextFromHTML("<p>Line one<br />Line two</p>")).toBe("Line one\nLine two");
  });

  test("trims leading whitespace on inner lines", () => {
    expect(extractPlainTextFromHTML("<p>a</p><p>   b</p><p>c</p>")).toBe("a\nb\nc");
  });

  describe("with a DOM parser", () => {
    test("adds newlines after block elements and BR, keeps inline text joined", () => {
      const html =
        "<h2>Travel   tips</h2><p> Guidance <strong>bold</strong> here<br>next </p><em>inline</em><a>more</a>";

      expect(extractPlainTextFromHTML(html, document)).toBe(
        "Travel tips\nGuidance bold here\nnext\ninlinemore"
      );
    });

    test("parses via the provided DOM parser", () => {
      const tags: string[] = [];

      const parser = {
        createElement: (tag: string) => {
          tags.push(tag);

          return document.createElement(tag);
        },
      };

      expect(extractPlainTextFromHTML("<p>Hello</p>", parser)).toBe("Hello");
      expect(tags).toEqual(["div"]);
    });

    test("limits consecutive line breaks to 2", () => {
      const html = "<p>a</p><br><br><br><br><p>b</p>";
      expect(extractPlainTextFromHTML(html, document)).toBe("a\n\nb");
    });

    test("strips scripts before parsing", () => {
      const html = "<p>Safe</p><script>alert(1)</script><div>Text</div>";
      expect(extractPlainTextFromHTML(html, document)).toBe("Safe\nText");
    });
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

  // Regression: abbreviation regex had no word boundary, so "Ms." was
  // matching inside "forms.", "Co." inside "Mexico.", etc. — swallowing
  // the trailing period and merging adjacent sentences.
  describe("abbreviation suffix matches", () => {
    test("splits 'forms. Please' into two sentences (Ms. should not match inside forms.)", () => {
      const text = "Many forms. Please check them.";
      expect(getSentences(text)).toEqual(["Many forms.", "Please check them."]);
    });

    test("splits 'Mexico. Then' into two sentences (Co. should not match inside Mexico.)", () => {
      const text = "I visited Mexico. Then home.";
      expect(getSentences(text)).toEqual(["I visited Mexico.", "Then home."]);
    });

    test("still treats real Ms./Co. abbreviations as non-terminal", () => {
      const text = "Ms. Smith works at Acme Co. and visits often.";
      expect(getSentences(text)).toEqual(["Ms. Smith works at Acme Co. and visits often."]);
    });
  });

  test("protects indented, multi-digit, lettered and double-spaced list markers", () => {
    expect(getSentences("Intro:\n  1. Open the form.")).toEqual(["Intro:", "1. Open the form."]);
    expect(getSentences("10. Tenth item.\na. Apple pie.\n1.  Two spaces.")).toEqual([
      "10. Tenth item.",
      "a. Apple pie.",
      "1. Two spaces.",
    ]);
  });

  test("does not split on a period inside a decimal number", () => {
    expect(getSentences("Rate is 3.5 percent.")).toEqual(["Rate is 3.5 percent."]);
  });

  test("trims whitespace left over after a heading break", () => {
    expect(getSentences("Title\n  Body text.")).toEqual(["Title", "Body text."]);
  });

  test("keeps sentences that merely start with punctuation", () => {
    expect(getSentences("...and so on.")).toEqual(["...and so on."]);
  });

  describe("heading length limit (150 chars, trimmed)", () => {
    test("treats a 149-char line as a heading even with a trailing space", () => {
      const line = "x".repeat(149);
      expect(getSentences(`${line} \nnext`)).toEqual([line, "next"]);
    });

    test("joins a 150-char line with the next line", () => {
      const line = "x".repeat(150);
      expect(getSentences(`${line}\nnext`)).toEqual([`${line} next`]);
    });

    test("joins long lines across a whitespace-only line", () => {
      const line = "word ".repeat(32).trim();
      expect(getSentences(`${line}\n \ntail`)).toEqual([`${line}   tail`]);
    });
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

  test("flags a 20-word sentence and pins the readability formulas", () => {
    const nineteen =
      "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen.";

    const twenty = `${nineteen.slice(0, -1)} twenty.`;
    const metrics = calculateReadability(`${nineteen} ${twenty}`);

    expect(metrics.sentenceCount).toBe(2);
    expect(metrics.wordCount).toBe(39);
    expect(metrics.longSentences).toBe(1);
    expect(metrics.avgWordsPerSentence).toBe(19.5);
    expect(metrics.avgSyllablesPerWord).toBe(1.6);
    expect(metrics.gradeLevel).toBe(11);
    expect(metrics.readingEase).toBe(48.2117307692308);
  });

  test("handles empty text gracefully", () => {
    const text = "";
    const metrics = calculateReadability(text);

    // Max with 1 to avoid division by zero
    expect(metrics.wordCount).toBe(1);
    expect(metrics.sentenceCount).toBe(1);
  });
});

describe("getEducationLevel", () => {
  test("returns Preschool for grade < 1", () => {
    expect(getEducationLevel(0)).toEqual({ level: "Preschool" });
    expect(getEducationLevel(0.5)).toEqual({ level: "Preschool" });
  });

  test("returns Primary 1-3 for grades 1-3", () => {
    expect(getEducationLevel(1)).toEqual({ level: "Primary 1-3" });
    expect(getEducationLevel(2)).toEqual({ level: "Primary 1-3" });
    expect(getEducationLevel(3)).toEqual({ level: "Primary 1-3" });
  });

  test("returns Primary 4-6 for grades 4-6", () => {
    expect(getEducationLevel(4)).toEqual({ level: "Primary 4-6" });
    expect(getEducationLevel(5)).toEqual({ level: "Primary 4-6" });
    expect(getEducationLevel(6)).toEqual({ level: "Primary 4-6" });
  });

  test("returns Secondary 1-2 for grades 7-8", () => {
    expect(getEducationLevel(7)).toEqual({ level: "Secondary 1-2" });
    expect(getEducationLevel(8)).toEqual({ level: "Secondary 1-2" });
  });

  test("returns Secondary 3-4 for grades 9-10", () => {
    expect(getEducationLevel(9)).toEqual({ level: "Secondary 3-4" });
    expect(getEducationLevel(10)).toEqual({ level: "Secondary 3-4" });
  });

  test("returns Pre-University/JC for grades 11-12", () => {
    expect(getEducationLevel(11)).toEqual({ level: "Pre-University/JC" });
    expect(getEducationLevel(12)).toEqual({ level: "Pre-University/JC" });
  });

  test("returns University for grades 13+", () => {
    expect(getEducationLevel(13)).toEqual({ level: "University" });
    expect(getEducationLevel(15)).toEqual({ level: "University" });
    expect(getEducationLevel(20)).toEqual({ level: "University" });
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
    expect(getWords(result.detectedLongSentences[0] ?? "").length).toBeGreaterThanOrEqual(
      LONG_SENTENCE_WORD_THRESHOLD
    );
  });

  test("flags a sentence of exactly 20 words as long", () => {
    const nineteen =
      "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen.";

    const twenty = `${nineteen.slice(0, -1)} twenty.`;
    const result = runAnalysis(`${nineteen} ${twenty}`);
    expect(result.detectedLongSentences).toEqual([twenty]);
  });

  test("detects single-word and two-word acronyms, sorted", () => {
    const result = runAnalysis("<p>The HDB and CPF rules apply at Sec 1 now.</p>");
    expect(result.detectedAcronyms).toEqual(["CPF", "HDB", "Sec 1"]);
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
