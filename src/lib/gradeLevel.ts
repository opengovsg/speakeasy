/**
 * Count syllables in a word using a simple approximation.
 * @param word - The word to count syllables for
 * @returns The number of syllables (minimum 1)
 */
export const countSyllables = (word: string): number => {
  word = word.toLowerCase().replace(/[^a-z]/g, "");
  if (word.length <= 3) return 1;
  const vowels = word.match(/[aeiouy]+/g);
  let count = vowels ? vowels.length : 1;
  if (word.endsWith("e")) count--;
  if (word.endsWith("le") && word.length > 2 && !/[aeiouy]/.test(word[word.length - 3])) count++;
  return Math.max(1, count);
};

/**
 * Calculate Flesch-Kincaid Grade Level for a given text.
 * @param text - Plain text to analyze
 * @returns Grade level (0 or higher)
 */
export const calculateGradeLevel = (text: string): number => {
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const words = text.split(/\s+/).filter((w) => w.length > 0);

  if (sentences.length === 0 || words.length === 0) return 0;

  const totalSyllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const avgWordsPerSentence = words.length / sentences.length;
  const avgSyllablesPerWord = totalSyllables / words.length;

  // Flesch-Kincaid Grade Level formula
  const gradeLevel = 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59;

  return Math.max(0, Math.round(gradeLevel * 10) / 10);
};

/**
 * Get a human-readable description for a target grade level.
 * @param gradeLevel - The target grade level
 * @returns A description string
 */
export const getTargetLevelDescription = (gradeLevel: number): string => {
  if (gradeLevel <= 6) {
    return "Primary school (ages 10-12) - widest reach";
  } else if (gradeLevel <= 8) {
    return "Secondary 1-2 (ages 13-14) - general public";
  } else if (gradeLevel <= 10) {
    return "Secondary 3-4 (ages 15-16)";
  } else if (gradeLevel <= 12) {
    return "Junior College (ages 17-18)";
  } else {
    return "University level - professionals";
  }
};
