import type { ChangeType } from "./changeTypes";

// Request payload for generate-improved endpoint
export interface GenerateImprovedRequest {
  text: string; // Plain text content
  htmlText: string; // HTML version
  metrics: {
    readingEaseScore: number;
    avgWordsPerSentence: number;
    avgSyllablesPerWord: number;
    jargonCount: number;
    jargonPercentage: number;
    jargonWords: string[];
    acronyms: { acronym: string }[];
    longSentences: number;
  };
  readingLevel: string;
  educationLevel: string;
  targetGradeLevel: number;
}

// Response payload from generate-improved endpoint
export interface GenerateImprovedResponse {
  improvedText: string; // HTML or plain text
  changesMade: ChangeType[];
  replacements: Replacement[];
  achievedGradeLevel: number;
}

export interface Replacement {
  type: "jargon" | "acronym";
  original: string;
  replacement: string;
}

/** Payload the store accepts when setting improved version (subset of API response). */
export type ImprovedVersionPayload = Pick<
  GenerateImprovedResponse,
  "improvedText" | "changesMade" | "replacements"
>;
