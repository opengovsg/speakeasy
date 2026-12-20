import { detectAcronymsInWords } from "./detectAcronymsInWords.js";
import { getSentences } from "./getSentences.js";
import { getWords } from "./getWords.js";
import { countSyllables, detectJargon } from "./jargon.js";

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

export interface PlainTextAnalysisResult {
  metrics: ReadabilityMetrics;
  detectedAcronyms: string[];
  detectedLongSentences: string[];
}

export function analyzePlainText(plainText: string): PlainTextAnalysisResult {
  const sentences = getSentences(plainText);
  const words = getWords(plainText);

  const sentenceWordCounts = sentences.map((s) => getWords(s).length);

  const totalSyllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const sentenceCount = Math.max(sentences.length, 1);
  const wordCount = Math.max(words.length, 1);

  const avgWordsPerSentence = wordCount / sentenceCount;
  const avgSyllablesPerWord = totalSyllables / wordCount;

  // Flesch-Kincaid Grade Level
  const gradeLevel = 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59;
  const roundedGradeLevel = Math.round(Math.max(0, gradeLevel));

  // Flesch Reading Ease
  const readingEase = 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord;

  const longSentences = sentenceWordCounts.filter(
    (count) => count >= LONG_SENTENCE_WORD_THRESHOLD
  ).length;

  const detectedLongSentences = sentences.filter(
    (_sentence, idx) => (sentenceWordCounts[idx] ?? 0) >= LONG_SENTENCE_WORD_THRESHOLD
  );

  // Detect jargon using the whitelist-based detection
  const jargonDetectionResult = detectJargon(plainText);
  const jargonWords = jargonDetectionResult.jargon;

  return {
    detectedAcronyms: detectAcronymsInWords(words),
    detectedLongSentences,
    metrics: {
      avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 10) / 10,
      avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
      gradeLevel: roundedGradeLevel,
      jargonWords,
      longSentences,
      readingEase: Math.max(0, Math.min(100, readingEase)),
      sentenceCount,
      wordCount,
    },
  };
}
