import { analyzePlainText } from "./analyzePlainText.js";
import type { ReadabilityMetrics } from "./analyzePlainText.js";
import { extractPlainTextFromHTML } from "./extractPlainTextFromHTML.js";

export { LONG_SENTENCE_WORD_THRESHOLD } from "./analyzePlainText.js";

export type { ReadabilityMetrics } from "./analyzePlainText.js";

export { escapeRegExp } from "./escapeRegExp.js";

export { extractPlainTextFromHTML } from "./extractPlainTextFromHTML.js";

export {
  getEducationLevel,
  PASSING_MAX_GRADE_LEVEL_SEC1_2,
  PASSING_MAX_GRADE_LEVEL_SEC3_4,
} from "./getEducationLevel.js";

export { getSentences } from "./getSentences.js";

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

  return analyzePlainText(plainText);
};
