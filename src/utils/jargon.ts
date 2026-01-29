import { allWhitelistedWords } from "./allWhitelistedWords";

// Function words that should not be checked for jargon
// These are basic grammar words, not vocabulary
const functionWords = new Set([
  // Articles
  "a",
  "an",
  "the",

  // Personal pronouns
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "me",
  "him",
  "her",
  "us",
  "them",
  "my",
  "your",
  "his",
  "her",
  "its",
  "our",
  "their",
  "mine",
  "yours",
  "hers",
  "ours",
  "theirs",
  "myself",
  "yourself",
  "himself",
  "herself",
  "itself",
  "ourselves",
  "yourselves",
  "themselves",

  // Demonstrative pronouns
  "this",
  "that",
  "these",
  "those",

  // Relative pronouns
  "who",
  "whom",
  "whose",
  "which",
  "what",

  // Indefinite pronouns
  "some",
  "any",
  "each",
  "every",
  "either",
  "neither",
  "one",
  "none",
  "all",
  "both",
  "few",
  "many",
  "several",
  "such",
  "someone",
  "anyone",
  "everyone",
  "something",
  "anything",
  "everything",
  "nothing",
  "somebody",
  "anybody",
  "everybody",
  "nobody",

  // Common prepositions
  "of",
  "in",
  "to",
  "for",
  "with",
  "on",
  "at",
  "from",
  "by",
  "about",
  "as",
  "into",
  "like",
  "through",
  "after",
  "over",
  "between",
  "out",
  "against",
  "during",
  "without",
  "before",
  "under",
  "around",
  "among",
  "throughout",
  "despite",
  "towards",
  "toward",
  "upon",
  "concerning",
  "off",
  "until",
  "till",
  "since",
  "across",
  "behind",
  "beyond",
  "plus",
  "except",
  "but",
  "up",
  "down",
  "near",
  "above",
  "below",

  // Coordinating conjunctions
  "and",
  "but",
  "or",
  "nor",
  "for",
  "yet",
  "so",

  // Subordinating conjunctions
  "although",
  "though",
  "while",
  "whereas",
  "if",
  "unless",
  "because",
  "since",
  "when",
  "whenever",
  "where",
  "wherever",
  "as",
  "than",
  "whether",
  "after",
  "before",
  "once",
  "until",
  "till",

  // Correlative conjunctions
  "both",
  "either",
  "neither",
  "not",
  "only",
  "whether",

  // Auxiliary/helping verbs
  "be",
  "am",
  "is",
  "are",
  "was",
  "were",
  "been",
  "being",
  "have",
  "has",
  "had",
  "having",
  "do",
  "does",
  "did",
  "doing",
  "will",
  "would",
  "shall",
  "should",
  "may",
  "might",
  "must",
  "can",
  "could",

  // Other common function words
  "not",
  "no",
  "yes",
  "there",
  "here",
  "now",
  "then",
  "how",
  "why",
  "when",
  "where",
  "too",
  "very",
  "also",
  "just",
  "only",
  "even",
  "still",
  "more",
  "most",
  "much",
  "so",
  "than",
  "therefore",
  "however",
  "thus",
  "hence",
  "indeed",
  "rather",
  "s",
  "t",
  "d",
  "ll",
  "ve",
  "re",
  "m", // Contractions
]);

// Common world cities and Singapore locations
const properNouns = new Set([
  // Major world cities
  "london",
  "paris",
  "tokyo",
  "beijing",
  "shanghai",
  "seoul",
  "bangkok",
  "delhi",
  "mumbai",
  "moscow",
  "istanbul",
  "cairo",
  "lagos",
  "nairobi",
  "johannesburg",
  "sydney",
  "melbourne",
  "toronto",
  "vancouver",
  "chicago",
  "houston",
  "philadelphia",
  "boston",
  "atlanta",
  "seattle",
  "francisco",
  "angeles",
  "york",
  "washington",
  "miami",
  "dallas",
  "amsterdam",
  "brussels",
  "berlin",
  "rome",
  "madrid",
  "barcelona",
  "vienna",
  "prague",
  "stockholm",
  "copenhagen",
  "helsinki",
  "oslo",
  "dublin",
  "lisbon",
  "athens",
  "budapest",
  "warsaw",
  "bucharest",
  "sofia",
  "zagreb",
  "belgrade",
  "kiev",
  "minsk",
  "karachi",
  "dhaka",
  "manila",
  "jakarta",
  "hanoi",
  "kuala",
  "lumpur",
  "singapore",
  "hong",
  "kong",
  "taipei",
  "osaka",
  "nagoya",
  "sapporo",
  "fukuoka",
  "dubai",
  "abu",
  "dhabi",
  "doha",
  "riyadh",
  "jeddah",
  "tehran",
  "baghdad",
  "damascus",
  "beirut",
  "jerusalem",
  "tel",
  "aviv",
  "amman",
  "kuwait",
  "mexico",
  "bogota",
  "lima",
  "santiago",
  "buenos",
  "aires",
  "paulo",
  "janeiro",
  "caracas",
  "quito",
  "montevideo",
  "asuncion",
  "auckland",
  "wellington",
  "suva",
  "port",
  "moresby",

  // Singapore locations
  "jurong",
  "tampines",
  "woodlands",
  "bedok",
  "hougang",
  "yishun",
  "choa",
  "chu",
  "kang",
  "punggol",
  "sengkang",
  "bishan",
  "toa",
  "payoh",
  "ang",
  "mo",
  "kio",
  "clementi",
  "bukit",
  "batok",
  "panjang",
  "sembawang",
  "kallang",
  "queenstown",
  "geylang",
  "marine",
  "parade",
  "pasir",
  "ris",
  "serangoon",
  "novena",
  "orchard",
  "bugis",
  "raffles",
  "place",
  "chinatown",
  "little",
  "india",
  "sentosa",
  "changi",
  "marina",
  "bay",
  "east",
  "coast",

  // Common school-related terms
  "primary",
  "secondary",
  "junior",
  "college",
  "polytechnic",
  "university",
  "school",
  "institute",
  "academy",
  "kindergarten",
  "preschool",
]);

// Helper to check if a word is likely a genuine proper noun (person, organisation, place)
// Returns true only if the word meets strict criteria, excluding formatting-based capitalisation
function isLikelyProperNoun(word: string, originalText: string): boolean {
  const capitalWord = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();

  // Condition 1: Multi-word capitalised phrase (e.g., "Health Promotion Board", "National University")
  // Check if the word appears adjacent to other capitalised words
  const multiWordBefore = new RegExp(`\\b[A-Z][a-z]+\\s+${capitalWord}\\b`);
  const multiWordAfter = new RegExp(`\\b${capitalWord}\\s+[A-Z][a-z]+\\b`);

  if (multiWordBefore.test(originalText) || multiWordAfter.test(originalText)) {
    return true;
  }

  // Condition 2: Capitalised mid-sentence, preceded by a lowercase letter
  // Pattern: [lowercase letter][whitespace][Capital Word]
  // This excludes sentence-initial (". Word"), line-initial ("\n Word"), and bullet points ("- Word")
  const midSentencePattern = new RegExp(`[a-z]\\s+${capitalWord}\\b`);

  if (midSentencePattern.test(originalText)) {
    return true;
  }

  // Condition 3: ALL-CAPS acronym with 2+ letters
  if (word.length >= 2) {
    const allCapsPattern = new RegExp(`\\b${word.toUpperCase()}\\b`);
    if (allCapsPattern.test(originalText)) {
      return true;
    }
  }

  return false;
}

// Helper to check if a word is an acronym (all caps or multiple capitals)
function isAcronymWord(word: string, originalText: string): boolean {
  // Find the original case of the word in the text
  const wordPattern = new RegExp(`\\b${word}\\b`, "i");
  const match = originalText.match(wordPattern);

  if (!match) return false;

  const originalWord = match[0];

  // Check if it's all uppercase (2+ letters)
  if (
    originalWord.length >= 2 &&
    originalWord === originalWord.toUpperCase() &&
    /^[A-Z]+$/.test(originalWord)
  ) {
    return true;
  }

  // Check if it has multiple uppercase letters (like "PhD", "iOS")
  const uppercaseCount = (originalWord.match(/[A-Z]/g) || []).length;
  if (uppercaseCount >= 2) {
    return true;
  }

  return false;
}

// Helper function to detect jargon using whitelist approach
// A word is considered jargon if it's:
// 1. NOT a function word (articles, pronouns, prepositions, conjunctions)
// 2. NOT a proper noun (names, cities, schools - detected by capitalization)
// 3. NOT an acronym (SUTD, ACYF, etc.)
// 4. NOT in the whitelisted words list (Oxford A1-C1 + countries + Singapore terms)
// 5. Has 4+ letters
// 6. Has 3 or more syllables
export function detectJargon(text: string): { found: boolean; jargon: string[] } {
  const wordPattern = /\b[a-zA-Z]+\b/g;
  const words = text.match(wordPattern) || [];

  const jargonWords: Set<string> = new Set();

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

  return {
    found: jargonWords.size > 0,
    jargon: Array.from(jargonWords).sort(),
  };
}

// Syllable counting function
export function countSyllables(word: string): number {
  word = word.toLowerCase().trim();
  if (word.length <= 3) return 1;

  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
  word = word.replace(/^y/, "");

  const syllables = word.match(/[aeiouy]{1,2}/g);
  return syllables ? syllables.length : 1;
}

// Legacy export for backwards compatibility
export function containsJargon(text: string): { found: boolean; jargon: string[] } {
  return detectJargon(text);
}

// Check if a single word is jargon
export function isJargon(word: string, originalText: string = ""): boolean {
  const cleanWord = word.toLowerCase().replace(/[^a-z]/g, "");

  if (!cleanWord || cleanWord.length <= 3) return false;

  // Skip function words
  if (functionWords.has(cleanWord)) return false;

  // Skip proper nouns
  if (properNouns.has(cleanWord)) return false;

  // Skip if likely a proper noun (capitalised mid-sentence)
  if (originalText && isLikelyProperNoun(cleanWord, originalText)) return false;

  // Skip acronyms
  if (originalText && isAcronymWord(cleanWord, originalText)) return false;

  if (allWhitelistedWords.has(cleanWord)) return false;

  // Skip words with 3 or fewer syllables (only flag words with MORE than 3 syllables)
  const syllableCount = countSyllables(cleanWord);
  if (syllableCount <= 3) return false;

  return true;
}

// Detailed analysis of why a word is or isn't jargon
export function analyzeWord(
  word: string,
  originalText: string = "",
): {
  isJargon: boolean;
  reason: string;
  syllableCount: number;
} {
  const cleanWord = word.toLowerCase().replace(/[^a-z]/g, "");

  if (!cleanWord) {
    return { isJargon: false, reason: "Empty word", syllableCount: 0 };
  }

  if (cleanWord.length <= 3) {
    return { isJargon: false, reason: "Too short (≤3 letters)", syllableCount: 0 };
  }

  // Skip function words
  if (functionWords.has(cleanWord)) {
    return {
      isJargon: false,
      reason: "Function word (article/pronoun/preposition/conjunction)",
      syllableCount: countSyllables(cleanWord),
    };
  }

  // Skip proper nouns
  if (properNouns.has(cleanWord)) {
    return {
      isJargon: false,
      reason: "Proper noun (city/location)",
      syllableCount: countSyllables(cleanWord),
    };
  }

  // Skip if likely a proper noun (capitalised mid-sentence)
  if (originalText && isLikelyProperNoun(cleanWord, originalText)) {
    return {
      isJargon: false,
      reason: "Likely proper noun (capitalised mid-sentence)",
      syllableCount: countSyllables(cleanWord),
    };
  }

  // Skip acronyms
  if (originalText && isAcronymWord(cleanWord, originalText)) {
    return { isJargon: false, reason: "Acronym", syllableCount: countSyllables(cleanWord) };
  }

  // Check whitelist
  if (allWhitelistedWords.has(cleanWord)) {
    return {
      isJargon: false,
      reason: "In common words whitelist",
      syllableCount: countSyllables(cleanWord),
    };
  }

  // Check syllables
  const syllableCount = countSyllables(cleanWord);
  if (syllableCount <= 3) {
    return {
      isJargon: false,
      reason: `Only ${syllableCount} syllable${syllableCount !== 1 ? "s" : ""} (need 4+)`,
      syllableCount,
    };
  }

  // It's jargon!
  return {
    isJargon: true,
    reason: `Flagged as jargon (${syllableCount} syllables, not in whitelist)`,
    syllableCount,
  };
}
