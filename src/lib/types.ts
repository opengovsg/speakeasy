import type { ChangeType } from "./changeTypes.js";

/** Payload sent by the client. Content can be HTML or plain text; backend handles both. */
export interface GenerateImprovedApiRequest {
  htmlText: string;
}

/** Internal request: API payload + metrics derived on the backend. Passed to the LLM prompt. */
export interface GenerateImprovedRequest extends GenerateImprovedApiRequest {
  metrics: {
    jargonWords: string[];
    acronyms: { acronym: string }[];
    longSentences: number;
  };
}

// Response payload from POST /api/generate-improved
export interface GenerateImprovedResponse {
  /** HTML or plain text */
  improvedText: string;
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
