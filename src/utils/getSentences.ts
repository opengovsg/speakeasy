import { escapeRegExp } from "./escapeRegExp.js";
import { SEPARATOR_ONLY_RE } from "./getWords.js";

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
  for (const [index, abbr] of abbreviations.entries()) {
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
  processedText = processedText.replaceAll(/\n{2,}/gu, "|||SENTENCE_BREAK|||");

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

      if (SEPARATOR_ONLY_RE.test(s)) {
        return false;
      }

      return true;
    });

  return sentences;
};
