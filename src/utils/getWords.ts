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
    .split(/\s+/u)
    .filter((w) => w.length > 0)
    .map((w) => {
      // Detect list markers ("1.", "23.", "a.") before stripping punctuation so
      // we can drop them entirely instead of leaving a bare digit/letter behind.
      if (/^(?<marker>\d{1,3}|[a-z])\.$/iu.test(w)) {
        return "";
      }

      // Strip trailing punctuation for word detection
      // But keep hyphens, apostrophes, and periods in numbers (3.5)
      return w.replace(/[.,!?;:]+$/u, "");
    })
    .filter((w) => {
      if (w.length === 0) {
        return false;
      }

      // Filter out standalone punctuation
      if (/^[.,!?;:]+$/u.test(w)) {
        return false;
      }

      // Filter out bullet point symbols
      if (/^[•\-*+]$/u.test(w)) {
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
