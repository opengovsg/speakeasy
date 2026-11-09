const VOWEL_RE = /[aeiouy]/u;
const SENTENCE_SPLIT_RE = /[.!?]+/u;
const WORD_SPLIT_RE = /\s+/u;

/**
 * Count syllables in a word using a simple approximation.
 * @param word - The word to count syllables for
 * @returns The number of syllables (minimum 1)
 */
export const countSyllables = (word: string): number => {
  const normalized = word.toLowerCase().replaceAll(/[^a-z]/gu, "");

  if (normalized.length <= 3) {
    return 1;
  }

  const vowels = normalized.match(/[aeiouy]+/gu);
  let count = 1;

  if (vowels !== null) {
    count = vowels.length;
  }

  if (normalized.endsWith("e")) {
    count -= 1;
  }

  const thirdFromEnd = normalized.at(-3) ?? "";

  if (
    normalized.endsWith("le") &&
    normalized.length > 2 &&
    thirdFromEnd.length > 0 &&
    !VOWEL_RE.test(thirdFromEnd)
  ) {
    count += 1;
  }

  return Math.max(1, count);
};

/**
 * Calculate Flesch-Kincaid Grade Level for a given text.
 * @param text - Plain text to analyze
 * @returns Grade level (0 or higher)
 */
export const calculateGradeLevel = (text: string): number => {
  const sentences = text.split(SENTENCE_SPLIT_RE).filter((s) => s.trim().length > 0);
  const words = text.split(WORD_SPLIT_RE).filter((w) => w.length > 0);

  if (sentences.length === 0 || words.length === 0) {
    return 0;
  }

  const totalSyllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const avgWordsPerSentence = words.length / sentences.length;
  const avgSyllablesPerWord = totalSyllables / words.length;

  // Flesch-Kincaid Grade Level formula
  const gradeLevel = 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59;

  return Math.max(0, Math.round(gradeLevel * 10) / 10);
};
