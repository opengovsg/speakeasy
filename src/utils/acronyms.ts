import { acronymBlacklist, fileTypes, unitsAndMeasurements } from "./acronymLists.js";

// Returns the detected acronym form (raw or cleaned) or null.
// Checks the raw input against the blacklist first so entries with digits or
// spaces (e.g. "P1", "Sec 1") remain reachable.
export const detectAcronymForm = (word: string, commonWords?: Set<string>): string | null => {
  const trimmed = word.trim();

  // Check raw input against blacklist (supports entries with digits/whitespace)
  if (acronymBlacklist.has(trimmed)) {
    return trimmed;
  }

  const cleanWord = trimmed.replaceAll(/[^a-zA-Z&]/gu, "");

  // Exclude file types
  if (fileTypes.has(cleanWord.toUpperCase())) {
    return null;
  }

  // Exclude units and measurements
  if (unitsAndMeasurements.has(cleanWord.toUpperCase())) {
    return null;
  }

  // Exclude common words from Oxford list
  if (commonWords?.has(cleanWord.toLowerCase()) === true) {
    return null;
  }

  // Check if in blacklist
  if (acronymBlacklist.has(cleanWord)) {
    return cleanWord;
  }

  // Check if ALL CAPS and length >= 3 (no upper cap)
  if (cleanWord.length >= 3 && cleanWord === cleanWord.toUpperCase()) {
    return cleanWord;
  }

  return null;
};

// Check if a word is an acronym
export const isAcronym = (word: string, commonWords?: Set<string>): boolean =>
  detectAcronymForm(word, commonWords) !== null;
