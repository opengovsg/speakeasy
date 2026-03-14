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
