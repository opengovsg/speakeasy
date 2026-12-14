import { decodeHTML } from "entities";
import sanitizeHtml from "sanitize-html";

import { SANITIZE_HTML_ANALYSIS_OPTIONS } from "../lib/sanitizeHtmlConfig.js";
import { detectAcronymForm } from "./acronyms.js";
import { allWhitelistedWords } from "./allWhitelistedWords.js";
import { getWords } from "./getWords.js";
import { countSyllables, detectJargon } from "./jargon.js";

const BLOCK_ELEMENT_TAG_NAME_RE = /^(?<tagName>H[1-6]|P|LI|BLOCKQUOTE|DIV|UL|OL)$/u;
const PUNCTUATION_ONLY_SENTENCE_RE = /^[.\-_*=…]+$/u;

/** Sentences with this many words or more are considered "long" for analysis. */
export const LONG_SENTENCE_WORD_THRESHOLD = 20;

/** Benchmark/guardrail thresholds (Flesch-Kincaid grade level). */
export const PASSING_MAX_GRADE_LEVEL_SEC1_2 = 8;
export const PASSING_MAX_GRADE_LEVEL_SEC3_4 = 10;

/**
 * Readability metrics calculated using Flesch-Kincaid formulas
 */
export interface ReadabilityMetrics {
  gradeLevel: number;
  readingEase: number;
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  avgSyllablesPerWord: number;
  longSentences: number;
  jargonWords: string[];
}

/**
 * Education level mapping result
 */
interface EducationLevel {
  level: string;
}

/**
 * Escapes characters that have special meaning in regular expressions
 */
export const escapeRegExp = (input: string): string =>
  input.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/**
 * Extracts plain text from HTML, preserving line breaks between block elements.
 * Use this for: readability analysis (sentence/word splitting + Flesch-Kincaid metrics).
 * For security preflight checks and `calculateGradeLevel` (plain-text only), use `htmlUtils.extractPlainText`.
 *
 * This version works in both browser and Node.js/Bun environments.
 *
 * Acceptance test:
 * - Input: "<h2>Travel tips</h2><p>Guidance...</p>"
 * - Output: "Travel tips\nGuidance..."
 * - NOT: "Travel tipsGuidance..." (no word merging)
 *
 * @param html - HTML string to extract text from
 * @param domParser - Optional DOM parser for browser environments. If not provided,
 *                    uses a regex-based approach suitable for testing.
 */
export const extractPlainTextFromHTML = (
  html: string,
  domParser?: {
    createElement: (tag: string) => { innerHTML: string; childNodes: NodeListOf<ChildNode> };
  }
): string => {
  // If DOM parser is provided (browser environment), use it
  if (domParser) {
    // Sanitize before assigning to innerHTML to avoid executing scripts or event handlers
    const safeHtml = sanitizeHtml(html, SANITIZE_HTML_ANALYSIS_OPTIONS);
    const tempDiv = domParser.createElement("div");
    tempDiv.innerHTML = safeHtml;

    const extractTextFromNode = (node: ChildNode): string => {
      // If it's a text node, return its content
      if (node.nodeType === 3) {
        // Node.TEXT_NODE = 3
        return node.textContent ?? "";
      }

      // If it's an element node
      if (node.nodeType === 1 && node instanceof Element) {
        const element = node;
        const { tagName } = element;

        // Block elements should have newlines after them
        const isBlockElement = BLOCK_ELEMENT_TAG_NAME_RE.test(tagName);

        // BR is a special case - just newline
        if (tagName === "BR") {
          return "\n";
        }

        // Recursively process children
        let childText = "";

        for (const child of element.childNodes) {
          childText += extractTextFromNode(child);
        }

        // Add newline after block elements
        if (isBlockElement) {
          return `${childText}\n`;
        }

        return childText;
      }

      return "";
    };

    let plainText = "";

    for (const child of tempDiv.childNodes) {
      plainText += extractTextFromNode(child);
    }

    // Clean up excessive spaces on the same line, but preserve line breaks
    return (
      plainText
        .split("\n")
        .map((line) => line.replaceAll(/\s+/gu, " ").trim())
        .join("\n")
        // Max 2 consecutive line breaks
        .replaceAll(/\n{3,}/gu, "\n\n")
        .trim()
    );
  }

  // Regex-based fallback for non-browser environments (testing)
  let text = html;

  // Replace BR tags with newlines, then newlines after block elements (so structure is preserved after tag stripping)
  text = text.replaceAll(/<br\s*\/?>/giu, "\n");
  text = text.replaceAll(/<\/(?<tag>h[1-6]|p|li|blockquote|div|ul|ol)>/giu, "\n");

  // Strip all HTML tags using a well-tested sanitization library (handles malformed HTML, comments, etc.)
  text = sanitizeHtml(text, { allowedAttributes: {}, allowedTags: [] });

  // Decode HTML entities using a well-tested library (handles named, numeric, hex, corner cases)
  text = decodeHTML(text);

  // Clean up excessive spaces on the same line, but preserve line breaks
  return (
    text
      .split("\n")
      .map((line) => line.replaceAll(/\s+/gu, " ").trim())
      .join("\n")
      // Max 2 consecutive line breaks
      .replaceAll(/\n{3,}/gu, "\n\n")
      .trim()
  );
};

/**
 * Splits text into sentences based on readability rules.
 * Sentence boundaries: ., ?, !, newlines, double line breaks
 * Excludes: separator lines (……, ---, etc.)
 * Handles common abbreviations (e.g., i.e., etc., Dr., Mr., etc.)
 * Handles numbered/bulleted lists (1., 2., •, -, etc.)
 *
 * Acceptance test:
 * - Input: "Travel tips\nGuidance for citizens..."
 * - Output: ["Travel tips", "Guidance for citizens..."]
 * - Input: "1. What is property tax?"
 * - Output: ["1. What is property tax?"]
 */
export const getSentences = (text: string): string[] => {
  // Common abbreviations that should not be treated as sentence boundaries
  const abbreviations = [
    "e.g.",
    "i.e.",
    "etc.",
    "vs.",
    "viz.",
    "Dr.",
    "Mr.",
    "Mrs.",
    "Ms.",
    "Prof.",
    "Sr.",
    "Jr.",
    "Ph.D.",
    "M.D.",
    "U.S.",
    "U.K.",
    "U.N.",
    "a.m.",
    "p.m.",
    "Inc.",
    "Ltd.",
    "Corp.",
    "Co.",
  ];

  // Replace abbreviations with placeholders - OPTIMIZED VERSION
  let processedText = text;
  const abbreviationMap: { [key: string]: string } = {};

  // Pre-compile all regexes ONCE
  for (let index = 0; index < abbreviations.length; index += 1) {
    const abbr = abbreviations[index];

    if (abbr === undefined) {
      continue;
    }

    const placeholder = `|||ABBR_${index}|||`;
    abbreviationMap[placeholder] = abbr;

    const escaped = escapeRegExp(abbr);
    processedText = processedText.replaceAll(new RegExp(`\\b${escaped}`, "giu"), placeholder);
  }

  // Protect numbered list markers (1., 2., 3., etc.) and lettered lists (a., b., c.)
  // Replace with placeholders to prevent them from being treated as sentence boundaries
  processedText = processedText.replaceAll(
    /(?<lineBreak>\n|^)(?<indent>\s*)(?<listMarker>\d+|[a-z])\.\s+/giu,
    (_match, newline, spaces, num) => `${newline}${spaces}|||LIST_${num}|||`
  );

  // First, replace double line breaks with a special marker
  processedText = processedText.replaceAll(/\n\n+/gu, "|||SENTENCE_BREAK|||");

  // NEW: Detect headings (lines without ending punctuation)
  // A heading is a line that doesn't end with .!? and is reasonably short
  processedText = processedText.replaceAll(
    /(?<lineChunk>[^.!?\n]+)\n/gu,
    (_match, lineChunk: string) => {
      const trimmed = lineChunk.trim();

      // If line is non-empty, reasonably short, and doesn't end with punctuation
      // treat it as a heading (separate sentence)
      if (trimmed.length > 0 && trimmed.length < 150) {
        return `${lineChunk}|||SENTENCE_BREAK|||`;
      }

      // Keep original if too long (likely body text wrapping)
      return _match;
    }
  );

  // Split on sentence boundaries (., ?, !)
  processedText = processedText.replaceAll(
    /(?<punct>[.!?])(?<after>\s+|$|(?=\|))/gu,
    "$1|||SENTENCE_BREAK|||"
  );

  // Replace remaining single newlines with space (not sentence breaks)
  processedText = processedText.replaceAll("\n", " ");

  // Now split on our marker
  const sentences = processedText
    .split("|||SENTENCE_BREAK|||")
    .map((s) => {
      // Restore abbreviations - OPTIMIZED
      let sentence = s;

      for (const [placeholder, abbr] of Object.entries(abbreviationMap)) {
        sentence = sentence.split(placeholder).join(abbr);
      }

      // Restore numbered/lettered list markers
      sentence = sentence.replaceAll(
        /\|\|\|LIST_(?<num>\d+|[a-z])\|\|\|/giu,
        (_match, num) => `${num}. `
      );

      return sentence.trim();
    })
    .filter((s) => {
      if (s.length === 0) {
        return false;
      }

      if (PUNCTUATION_ONLY_SENTENCE_RE.test(s)) {
        return false;
      }

      return true;
    });

  return sentences;
};

/**
 * Splits text into words based on readability rules.
 * - Words are separated by whitespace
 * - Hyphenated words count as 1 word (state-of-the-art)
 * - Acronyms count as 1 word (CPF)
 * - Years count as 1 word (1984, 2025)
 * - Numbers count as 1 word (100, 3.5)
 * - Excludes list markers (1., 2., a., b., •, -, etc.)
 *
 * Acceptance test:
 * - Input: "Travel tips\nGuidance..."
 * - Output: ["Travel", "tips", "Guidance", ...]
 * - NOT: ["Travel", "tipsGuidance", ...]
 * - Input: "1. Property tax"
 * - Output: ["Property", "tax"] (excludes "1.")
 * - Input: "Budget 2025"
 * - Output: ["Budget", "2025"] (includes year)
 */
export { getWords } from "./getWords.js";

interface PlainTextAnalysisResult {
  metrics: ReadabilityMetrics;
  detectedAcronyms: string[];
  detectedLongSentences: string[];
}

function analyzePlainText(plainText: string): PlainTextAnalysisResult {
  const sentences = getSentences(plainText);
  const words = getWords(plainText);

  const sentenceWordCounts = sentences.map((s) => getWords(s).length);

  const totalSyllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const sentenceCount = Math.max(sentences.length, 1);
  const wordCount = Math.max(words.length, 1);

  const avgWordsPerSentence = wordCount / sentenceCount;
  const avgSyllablesPerWord = totalSyllables / wordCount;

  // Flesch-Kincaid Grade Level
  const gradeLevel = 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59;
  const roundedGradeLevel = Math.round(Math.max(0, gradeLevel));

  // Flesch Reading Ease
  const readingEase = 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord;

  const longSentences = sentenceWordCounts.filter(
    (count) => count >= LONG_SENTENCE_WORD_THRESHOLD
  ).length;

  const detectedLongSentences = sentences.filter(
    (_sentence, idx) => sentenceWordCounts[idx] >= LONG_SENTENCE_WORD_THRESHOLD
  );

  // Detect jargon using the whitelist-based detection
  const jargonDetectionResult = detectJargon(plainText);
  const jargonWords = jargonDetectionResult.jargon;

  const acronyms = new Set<string>();

  for (let i = 0; i < words.length; i += 1) {
    const form = detectAcronymForm(words[i], allWhitelistedWords);

    if (form !== null && form.length > 0) {
      acronyms.add(form);
    }

    if (i + 1 < words.length) {
      const pairForm = detectAcronymForm(`${words[i]} ${words[i + 1]}`, allWhitelistedWords);

      if (pairForm !== null && pairForm.length > 0) {
        acronyms.add(pairForm);
      }
    }
  }

  return {
    detectedAcronyms: (() => {
      const sorted = [...acronyms];
      sorted.sort((a: string, b: string) => a.localeCompare(b));

      return sorted;
    })(),
    detectedLongSentences,
    metrics: {
      avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 10) / 10,
      avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
      gradeLevel: roundedGradeLevel,
      jargonWords,
      longSentences,
      readingEase: Math.max(0, Math.min(100, readingEase)),
      sentenceCount,
      wordCount,
    },
  };
}

/**
 * Calculate Flesch-Kincaid readability metrics for already-extracted plain text.
 * Uses the same canonical pipeline as `runAnalysis()` so results stay consistent.
 */
export const calculateReadabilityFromPlainText = (plainText: string): ReadabilityMetrics =>
  analyzePlainText(plainText).metrics;

/**
 * Calculate Flesch-Kincaid readability metrics for text.
 *
 * @param text - HTML or plain text to analyze
 * @param domParser - Optional DOM parser for browser environments
 * @returns ReadabilityMetrics object containing grade level, reading ease, and other metrics
 */
export const calculateReadability = (
  text: string,
  domParser?: {
    createElement: (tag: string) => { innerHTML: string; childNodes: NodeListOf<ChildNode> };
  }
): ReadabilityMetrics => {
  const plainText = extractPlainTextFromHTML(text, domParser);

  return calculateReadabilityFromPlainText(plainText);
};

/** DOM parser type used for browser environments. */
interface DomParser {
  createElement: (tag: string) => { innerHTML: string; childNodes: NodeListOf<ChildNode> };
}

interface RunAnalysisResult {
  metrics: ReadabilityMetrics;
  detectedAcronyms: string[];
  detectedLongSentences: string[];
}

/**
 * Run full text analysis: metrics, acronyms, long sentences.
 * Used by the store so analysis logic lives in one place.
 */
export const runAnalysis = (html: string, domParser?: DomParser): RunAnalysisResult => {
  const plainText = extractPlainTextFromHTML(html, domParser);
  const analysis = analyzePlainText(plainText);

  return analysis;
};

/**
 * Get education level from Flesch-Kincaid grade only.
 * Note: This does NOT use Reading Ease. Grade and Reading Ease are different formulas
 * (same inputs: sentence length, word length), so the same text can have e.g. grade 7
 * ("Secondary 1-2") but Reading Ease < 60.
 *
 * Mapping: American grade → Singapore education level
 * - below 1: Preschool
 * - 1-3: Primary 1-3
 * - 4-6: Primary 4-6
 * - 7-8: Secondary 1-2
 * - 9-10: Secondary 3-4
 * - 11-12: Pre-university/JC
 * - 13+: University
 */
export const getEducationLevel = (gradeLevel: number): EducationLevel => {
  if (gradeLevel < 1) {
    return { level: "Preschool" };
  }

  if (gradeLevel <= 3) {
    return { level: "Primary 1-3" };
  }

  if (gradeLevel <= 6) {
    return { level: "Primary 4-6" };
  }

  if (gradeLevel <= PASSING_MAX_GRADE_LEVEL_SEC1_2) {
    return { level: "Secondary 1-2" };
  }

  if (gradeLevel <= PASSING_MAX_GRADE_LEVEL_SEC3_4) {
    return { level: "Secondary 3-4" };
  }

  if (gradeLevel <= 12) {
    return { level: "Pre-University/JC" };
  }

  return { level: "University" };
};
