import { allWhitelistedWords } from "./allWhitelistedWords.js";
import { functionWords, properNouns } from "./jargonWordLists.js";

// Helper to check if a word is likely a genuine proper noun (person, organisation, place)
// Returns true only if the word meets strict criteria, excluding formatting-based capitalisation
const isLikelyProperNoun = (word: string, originalText: string): boolean => {
  const capitalWord = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();

  // Condition 1: Multi-word capitalised phrase (e.g., "Health Promotion Board", "National University")
  // Check if the word appears adjacent to other capitalised words
  const multiWordBefore = new RegExp(`\\b[A-Z][a-z]+\\s+${capitalWord}\\b`, "u");
  const multiWordAfter = new RegExp(`\\b${capitalWord}\\s+[A-Z][a-z]+\\b`, "u");

  if (multiWordBefore.test(originalText) || multiWordAfter.test(originalText)) {
    return true;
  }

  // Condition 2: Capitalised mid-sentence, preceded by a lowercase letter
  // Pattern: [lowercase letter][whitespace][Capital Word]
  // This excludes sentence-initial (". Word"), line-initial ("\n Word"), and bullet points ("- Word")
  const midSentencePattern = new RegExp(`[a-z]\\s+${capitalWord}\\b`, "u");

  if (midSentencePattern.test(originalText)) {
    return true;
  }

  // Condition 3: ALL-CAPS acronym with 2+ letters
  if (word.length >= 2) {
    const allCapsPattern = new RegExp(`\\b${word.toUpperCase()}\\b`, "u");

    if (allCapsPattern.test(originalText)) {
      return true;
    }
  }

  return false;
};

// Helper to check if a word is an acronym (all caps or multiple capitals)
const collator = new Intl.Collator();
const UPPERCASE_ACRONYM_RE = /^[A-Z]+$/u;
const SYLLABLE_SUFFIX_TRIM_RE = /(?:[^laeiouy]es|ed|[^laeiouy]e)$/u;
const LEADING_Y_RE = /^y/u;

const isAcronymWord = (word: string, originalText: string): boolean => {
  // Find the original case of the word in the text
  const wordPattern = new RegExp(`\\b${word}\\b`, "iu");
  const match = originalText.match(wordPattern);

  if (!match) {
    return false;
  }

  const [originalWord] = match;

  // Check if it's all uppercase (2+ letters)
  if (
    originalWord.length >= 2 &&
    originalWord === originalWord.toUpperCase() &&
    UPPERCASE_ACRONYM_RE.test(originalWord)
  ) {
    return true;
  }

  // Check if it has multiple uppercase letters (like "PhD", "iOS")
  const uppercaseCount = (originalWord.match(/[A-Z]/gu) ?? []).length;

  if (uppercaseCount >= 2) {
    return true;
  }

  return false;
};

// Syllable counting function
export const countSyllables = (word: string): number => {
  let w = word.toLowerCase().trim();

  if (w.length <= 3) {
    return 1;
  }

  w = w.replace(SYLLABLE_SUFFIX_TRIM_RE, "");
  w = w.replace(LEADING_Y_RE, "");

  const syllables = w.match(/[aeiouy]{1,2}/gu);

  if (syllables === null) {
    return 1;
  }

  return syllables.length;
};

interface JargonDetectionResult {
  found: boolean;
  jargon: string[];
}

// Helper function to detect jargon using whitelist approach
// A word is considered jargon if it's:
// 1. NOT a function word (articles, pronouns, prepositions, conjunctions)
// 2. NOT a proper noun (names, cities, schools - detected by capitalization)
// 3. NOT an acronym (SUTD, ACYF, etc.)
// 4. NOT in the whitelisted words list (Oxford A1-C1 + countries + Singapore terms)
// 5. Has 4+ letters
// 6. Has 3 or more syllables
export const detectJargon = (text: string): JargonDetectionResult => {
  const wordPattern = /\b[a-zA-Z]+\b/gu;
  const words = text.match(wordPattern) ?? [];

  const jargonWords = new Set<string>();

  for (const rawWord of words) {
    const word = rawWord.toLowerCase();

    // Skip function words (grammar words, not vocabulary)
    if (functionWords.has(word)) {
      continue;
    }

    // Skip proper nouns (cities, names, schools, etc.)
    if (properNouns.has(word)) {
      continue;
    }

    // Skip if it's likely a proper noun (capitalised mid-sentence)
    if (isLikelyProperNoun(word, text)) {
      continue;
    }

    // Skip acronyms (SUTD, ACYF, etc.)
    if (isAcronymWord(word, text)) {
      continue;
    }

    // Skip if it's a whitelisted word
    if (allWhitelistedWords.has(word)) {
      continue;
    }

    // Skip very short words (1-3 letters, likely not meaningful jargon)
    if (word.length <= 3) {
      continue;
    }

    // Skip words with 3 or fewer syllables (only flag words with MORE than 3 syllables)
    const syllableCount = countSyllables(word);

    if (syllableCount <= 3) {
      continue;
    }

    // Everything else is jargon
    jargonWords.add(word);
  }

  const jargon = [...jargonWords];
  jargon.sort(collator.compare);

  return {
    found: jargon.length > 0,
    jargon,
  };
};
