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
  };
  readingLevel: string;
  educationLevel: string;
  targetGradeLevel: number;
}

// Response payload from generate-improved endpoint
export interface GenerateImprovedResponse {
  improvedText: string; // HTML or plain text
  changesMade: string[]; // List of changes made
  criticalChanges: string[]; // Important changes to highlight
  replacements: Replacement[];
  achievedGradeLevel: number;
  simplificationNote?: string;
  debugPrompt?: string; // For debug panel
  debugRawResponse?: string; // For debug panel
}

export interface Replacement {
  type: "jargon" | "acronym";
  original: string;
  replacement: string;
  reason?: string;
}

// OpenAI structured output schema
export interface AITextImprovementOutput {
  improvedText: string;
  changesMade: string[];
  criticalChanges: string[];
  replacements: Replacement[];
  simplificationNote: string;
}
