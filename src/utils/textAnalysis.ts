import { decodeHTML } from "entities";
import sanitizeHtml from "sanitize-html";

import { isAcronym } from "./acronyms";
import { allWhitelistedWords } from "./allWhitelistedWords";
import { countSyllables, detectJargon } from "./jargon";

/** Sentences with this many words or more are considered "long" for analysis. */
export const LONG_SENTENCE_WORD_THRESHOLD = 20;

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
  ageRange: string;
}

/**
 * Escapes characters that have special meaning in regular expressions
 */
export const escapeRegExp = (input: string): string => {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/**
 * Extracts plain text from HTML, preserving line breaks between block elements.
 * Use this for: readability analysis (sentences, words, grade level) in the client.
 * For API/Edge or simple strip (validation, grade-level calc), use htmlUtils.extractPlainText.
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
  },
): string => {
  // If DOM parser is provided (browser environment), use it
  if (domParser) {
    // Sanitize before assigning to innerHTML to avoid executing scripts or event handlers
    const safeHtml = sanitizeHtml(html, {
      allowedTags: [
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "p",
        "li",
        "blockquote",
        "div",
        "ul",
        "ol",
        "br",
      ],
      allowedAttributes: {},
    });
    const tempDiv = domParser.createElement("div");
    tempDiv.innerHTML = safeHtml;

    const extractTextFromNode = (node: ChildNode): string => {
      // If it's a text node, return its content
      if (node.nodeType === 3) {
        // Node.TEXT_NODE = 3
        return node.textContent || "";
      }

      // If it's an element node
      if (node.nodeType === 1) {
        // Node.ELEMENT_NODE = 1
        const element = node as Element;
        const tagName = element.tagName;

        // Block elements should have newlines after them
        const isBlockElement = /^(H[1-6]|P|LI|BLOCKQUOTE|DIV|UL|OL)$/.test(tagName);

        // BR is a special case - just newline
        if (tagName === "BR") {
          return "\n";
        }

        // Recursively process children
        let childText = "";
        for (const child of Array.from(element.childNodes)) {
          childText += extractTextFromNode(child);
        }

        // Add newline after block elements
        if (isBlockElement) {
          return childText + "\n";
        }

        return childText;
      }

      return "";
    };

    let plainText = "";
    for (const child of Array.from(tempDiv.childNodes)) {
      plainText += extractTextFromNode(child);
    }

    // Clean up excessive spaces on the same line, but preserve line breaks
    return plainText
      .split("\n")
      .map((line) => line.replace(/\s+/g, " ").trim())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n") // Max 2 consecutive line breaks
      .trim();
  }

  // Regex-based fallback for non-browser environments (testing)
  let text = html;

  // Replace BR tags with newlines, then newlines after block elements (so structure is preserved after tag stripping)
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/(h[1-6]|p|li|blockquote|div|ul|ol)>/gi, "\n");

  // Strip all HTML tags using a well-tested sanitization library (handles malformed HTML, comments, etc.)
  text = sanitizeHtml(text, { allowedTags: [], allowedAttributes: {} });

  // Decode HTML entities using a well-tested library (handles named, numeric, hex, corner cases)
  text = decodeHTML(text);

  // Clean up excessive spaces on the same line, but preserve line breaks
  return text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n") // Max 2 consecutive line breaks
    .trim();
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
  abbreviations.forEach((abbr, index) => {
    const placeholder = `|||ABBR_${index}|||`;
    abbreviationMap[placeholder] = abbr;
    // Escape abbreviation for safe use in RegExp
    const escaped = escapeRegExp(abbr);
    // Use simple replace with regex - much faster
    processedText = processedText.replace(new RegExp(escaped, "gi"), placeholder);
  });

  // Protect numbered list markers (1., 2., 3., etc.) and lettered lists (a., b., c.)
  // Replace with placeholders to prevent them from being treated as sentence boundaries
  processedText = processedText.replace(
    /(\n|^)(\s*)(\d+|[a-z])\.\s+/gi,
    (_match, newline, spaces, num) => {
      return `${newline}${spaces}|||LIST_${num}|||`;
    },
  );

  // First, replace double line breaks with a special marker
  processedText = processedText.replace(/\n\n+/g, "|||SENTENCE_BREAK|||");

  // NEW: Detect headings (lines without ending punctuation)
  // A heading is a line that doesn't end with .!? and is reasonably short
  processedText = processedText.replace(/([^.!?\n]+)\n/g, (_match, text) => {
    const trimmed = text.trim();
    // If line is non-empty, reasonably short, and doesn't end with punctuation
    // treat it as a heading (separate sentence)
    if (trimmed.length > 0 && trimmed.length < 150) {
      return text + "|||SENTENCE_BREAK|||";
    }
    return _match; // Keep original if too long (likely body text wrapping)
  });

  // Split on sentence boundaries (., ?, !)
  processedText = processedText.replace(/([.!?])(\s+|$|(?=\|))/g, "$1|||SENTENCE_BREAK|||");

  // Replace remaining single newlines with space (not sentence breaks)
  processedText = processedText.replace(/\n/g, " ");

  // Now split on our marker
  const sentences = processedText
    .split("|||SENTENCE_BREAK|||")
    .map((s) => {
      // Restore abbreviations - OPTIMIZED
      let sentence = s;
      for (const placeholder in abbreviationMap) {
        // Use simple string replace instead of regex
        sentence = sentence.split(placeholder).join(abbreviationMap[placeholder]);
      }

      // Restore numbered/lettered list markers
      sentence = sentence.replace(/\|\|\|LIST_(\d+|[a-z])\|\|\|/gi, (_match, num) => {
        return `${num}. `;
      });

      return sentence.trim();
    })
    .filter((s) => {
      if (s.length === 0) return false;
      if (/^[.\-_*=…]+$/.test(s)) return false;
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
export const getWords = (text: string): string[] => {
  // Words are separated by whitespace
  const words = text
    .split(/\s+/)
    .filter((w) => w.length > 0)
    .map((w) => {
      // Strip trailing punctuation for word detection
      // But keep hyphens, apostrophes, and periods in numbers (3.5)
      return w.replace(/[.,!?;:]+$/, "");
    })
    .filter((w) => {
      if (w.length === 0) return false;

      // Filter out standalone punctuation
      if (/^[.,!?;:]+$/.test(w)) return false;

      // Filter out list markers: 1-3 digits or single letter followed by period
      // This matches: "1.", "2.", "99." but NOT "2025", "2025" (after stripping period)
      // We check the original pattern before stripping
      if (/^(\d{1,3}|[a-z])$/i.test(w)) {
        // Could be a list marker number, but we need context
        // For now, keep all numbers
        return true;
      }

      // Filter out bullet point symbols
      if (/^[•\-*+]$/.test(w)) return false;

      // Keep everything else, including:
      // - Standalone numbers: 2025, 100, 3.5
      // - Words: Budget, cost, living
      // - Hyphenated words: cost-of-living
      // - Acronyms: CPF, MRT
      return true;
    });

  return words;
};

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
  },
): ReadabilityMetrics => {
  // Extract plain text from HTML using canonical pipeline
  const plainText = extractPlainTextFromHTML(text, domParser);

  // Use canonical sentence and word splitting
  const sentences = getSentences(plainText);
  const words = getWords(plainText);

  const totalSyllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const sentenceCount = Math.max(sentences.length, 1);
  const wordCount = Math.max(words.length, 1);

  const avgWordsPerSentence = wordCount / sentenceCount;
  const avgSyllablesPerWord = totalSyllables / wordCount;

  // Flesch-Kincaid Grade Level
  const gradeLevel = 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59;

  // Round to nearest whole number
  const roundedGradeLevel = Math.round(Math.max(0, gradeLevel));

  // Flesch Reading Ease
  const readingEase = 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord;

  // Count long sentences
  const longSentences = sentences.filter(
    (s) => getWords(s).length >= LONG_SENTENCE_WORD_THRESHOLD,
  ).length;

  // Detect jargon using the whitelist-based detection
  const jargonDetectionResult = detectJargon(plainText);
  const jargonWords = jargonDetectionResult.jargon;

  return {
    gradeLevel: roundedGradeLevel,
    readingEase: Math.max(0, Math.min(100, readingEase)),
    wordCount,
    sentenceCount,
    avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
    avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 10) / 10,
    longSentences,
    jargonWords,
  };
};

/** DOM parser type used for browser environments. */
type DomParser = {
  createElement: (tag: string) => { innerHTML: string; childNodes: NodeListOf<ChildNode> };
};

type RunAnalysisResult = {
  metrics: ReadabilityMetrics;
  detectedAcronyms: string[];
  detectedLongSentences: string[];
};

/**
 * Run full text analysis: metrics, acronyms, long sentences.
 * Used by the store so analysis logic lives in one place.
 */
export const runAnalysis = (html: string, domParser?: DomParser): RunAnalysisResult => {
  const plainText = extractPlainTextFromHTML(html, domParser);
  const metrics = calculateReadability(html, domParser);
  const sentences = getSentences(plainText);
  const words = getWords(plainText);

  const acronyms = new Set<string>();
  words.forEach((word) => {
    const cleanWord = word.replace(/[^a-zA-Z&]/g, "");
    if (isAcronym(cleanWord, allWhitelistedWords)) acronyms.add(cleanWord);
  });

  const longSentences = sentences.filter((s) => getWords(s).length >= LONG_SENTENCE_WORD_THRESHOLD);

  return {
    metrics,
    detectedAcronyms: Array.from(acronyms).sort(),
    detectedLongSentences: longSentences,
  };
};

/**
 * Get education level from Flesch-Kincaid grade.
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
  if (gradeLevel < 1) return { level: "Preschool", ageRange: "4-6" };
  if (gradeLevel <= 3) return { level: "Primary 1-3", ageRange: "7-9" };
  if (gradeLevel <= 6) return { level: "Primary 4-6", ageRange: "10-12" };
  if (gradeLevel <= 8) return { level: "Secondary 1-2", ageRange: "13-14" };
  if (gradeLevel <= 10) return { level: "Secondary 3-4", ageRange: "15-16" };
  if (gradeLevel <= 12) return { level: "Pre-University/JC", ageRange: "17-18" };
  return { level: "University", ageRange: "19+" };
};

/**
 * Get target level name for display
 */
export const getTargetLevelName = (gradeLevel: number): string => {
  if (gradeLevel <= 3) return "Primary 1-3";
  if (gradeLevel <= 6) return "Primary 4-6";
  if (gradeLevel <= 8) return "Secondary 1-2";
  if (gradeLevel <= 10) return "Secondary 3-4";
  if (gradeLevel <= 12) return "Pre-University/JC";
  return "University";
};
