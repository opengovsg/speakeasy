import type { ChangeType } from "../lib/changeTypes";
import type { Replacement } from "../lib/types";
import type { ReadabilityMetrics } from "../utils/textAnalysis";

export type ViewStep = "default" | "analyzed" | "improved";

export interface AppSeed {
  viewStep?: ViewStep;
  text?: string;
  originalText?: string;
  metrics?: ReadabilityMetrics | null;
  improvedVersion?: string;
  improvedMetrics?: ReadabilityMetrics | null;
  changesMade?: ChangeType[];
  replacements?: Replacement[];
  detectedAcronyms?: string[];
  detectedLongSentences?: string[];
}

export interface AppContext {
  text: string;
  submittedText: string;
  originalText: string;
  metrics: ReadabilityMetrics | null;
  improvedVersion: string;
  improvedMetrics: ReadabilityMetrics | null;
  changesMade: ChangeType[];
  replacements: Replacement[];
  detectedAcronyms: string[];
  detectedLongSentences: string[];
}

export type AppEvent =
  | { type: "SET_TEXT"; text: string }
  | { type: "ANALYSE" }
  | { type: "BACK" }
  | { type: "GENERATE" }
  | { type: "LEAVE" }
  | { type: "UPDATE_IMPROVED"; content: string }
  | { type: "RESET" }
  | { type: "HYDRATE"; seed: AppSeed };
