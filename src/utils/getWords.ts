const WHITESPACE_SPLIT_RE = /\s+/u;
const LIST_MARKER_WORD_RE = /^(?<marker>\d{1,3}|[a-z])\.$/iu;
const TRAILING_PUNCTUATION_RE = /[.,!?;:]+$/u;
const BULLET_SYMBOL_RE = /^[•\-*+]$/u;

/** Separator runs ("---", "___", "…", "———"): not words, and not sentences either. */
export const SEPARATOR_ONLY_RE = /^[.\-_*=…—–]+$/u;

/**
 * Splits text into words (whitespace-separated, with trailing punctuation stripped).
 * Edge-safe: no Node-only or DOM dependencies. Use from API/Edge and shared code.
 *
 * - Input: "1. Property tax"
 * - Output: ["Property", "tax"] (excludes "1.")
 * - Input: "Budget 2025"
 * - Output: ["Budget", "2025"] (includes year)
 */
export const getWords = (text: string): string[] => {
  // Words are separated by whitespace
  const words = text
    .split(WHITESPACE_SPLIT_RE)
    .map((w) => {
      // Detect list markers ("1.", "23.", "a.") before stripping punctuation so
      // we can drop them entirely instead of leaving a bare digit/letter behind.
      if (LIST_MARKER_WORD_RE.test(w)) {
        return "";
      }

      // Strip trailing punctuation for word detection
      // But keep hyphens, apostrophes, and periods in numbers (3.5)
      return w.replace(TRAILING_PUNCTUATION_RE, "");
    })
    .filter((w) => {
      // Empty: split edges, list markers, and standalone punctuation (stripped to "" above)
      if (w.length === 0) {
        return false;
      }

      // Filter out bullet point symbols
      if (BULLET_SYMBOL_RE.test(w)) {
        return false;
      }

      // Filter out separator runs, matching getSentences, so word and sentence counts agree
      if (SEPARATOR_ONLY_RE.test(w)) {
        return false;
      }

      // Keep everything else, including:
      // - Standalone numbers: 2025, 100, 3.5
      // - Words: Budget, cost, living
      // - Hyphenated words: cost-of-living
      // - Acronyms: CPF, MRT
      return true;
    });

  return words;
};
