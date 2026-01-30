import { create } from "zustand";
import { type ReadabilityMetrics } from "../utils/textAnalysis";

// Types
export type AppState = "default" | "analyzed" | "improved";
export type TargetLevel = "professionals" | "general" | "widest";

export interface Replacement {
  type: "jargon" | "acronym";
  original: string;
  replacement: string;
  reason: string;
}

// Mapping from target level to grade level (constant, not state)
const TARGET_GRADE_MAP: Record<TargetLevel, number> = {
  professionals: 13, // University (minimum)
  general: 8, // Secondary 1-2 (grades 7-8)
  widest: 6, // Primary 4-6 (grades 4-6)
};

interface AppStore {
  // Core text state
  text: string;
  originalText: string;
  metrics: ReadabilityMetrics | null;

  // Improved version state
  improvedVersion: string;
  improvedMetrics: ReadabilityMetrics | null;
  changesMade: string[];
  criticalChanges: string[];
  replacements: Replacement[];

  // Target settings (only targetLevel is stored, grade is derived)
  targetLevel: TargetLevel;

  // UI state
  isMethodologyModalOpen: boolean;
  copiedImproved: boolean;
  isStartNewModalOpen: boolean;

  // View state (user can be in "edit" mode even with metrics)
  hasAnalysed: boolean;

  // Analysis results (only those not derivable from metrics)
  detectedAcronyms: string[];
  detectedLongSentences: string[];

  // Actions - Text
  setText: (text: string) => void;
  setOriginalText: (text: string) => void;
  setMetrics: (metrics: ReadabilityMetrics | null) => void;

  // Actions - Improved version
  setImprovedVersion: (version: string) => void;
  setImprovedMetrics: (metrics: ReadabilityMetrics | null) => void;
  setChangesMade: (changes: string[]) => void;
  setCriticalChanges: (changes: string[]) => void;
  setReplacements: (replacements: Replacement[]) => void;

  // Actions - Target settings
  setTargetLevel: (level: TargetLevel) => void;

  // Actions - UI state
  setIsMethodologyModalOpen: (isOpen: boolean) => void;
  setCopiedImproved: (copied: boolean) => void;
  setIsStartNewModalOpen: (isOpen: boolean) => void;

  // Actions - View state
  setHasAnalysed: (hasAnalysed: boolean) => void;

  // Actions - Analysis results
  setDetectedAcronyms: (acronyms: string[]) => void;
  setDetectedLongSentences: (sentences: string[]) => void;

  // Compound actions
  resetAnalysis: () => void;
  resetAll: () => void;

  // Derived getters (computed from other state)
  getAppState: () => AppState;
  getHasTextContent: () => boolean;
  getTargetGradeLevel: () => number;
  getDetectedJargon: () => string[];
}

export const useAppStore = create<AppStore>((set, get) => ({
  // Initial state - Core text
  text: "",
  originalText: "",
  metrics: null,

  // Initial state - Improved version
  improvedVersion: "",
  improvedMetrics: null,
  changesMade: [],
  criticalChanges: [],
  replacements: [],

  // Initial state - Target settings
  targetLevel: "general",

  // Initial state - UI
  isMethodologyModalOpen: false,
  copiedImproved: false,
  isStartNewModalOpen: false,

  // Initial state - View state
  hasAnalysed: false,

  // Initial state - Analysis results
  detectedAcronyms: [],
  detectedLongSentences: [],

  // Actions - Text
  setText: (text) => set({ text }),
  setOriginalText: (originalText) => set({ originalText }),
  setMetrics: (metrics) => set({ metrics }),

  // Actions - Improved version
  setImprovedVersion: (improvedVersion) => set({ improvedVersion }),
  setImprovedMetrics: (improvedMetrics) => set({ improvedMetrics }),
  setChangesMade: (changesMade) => set({ changesMade }),
  setCriticalChanges: (criticalChanges) => set({ criticalChanges }),
  setReplacements: (replacements) => set({ replacements }),

  // Actions - Target settings
  setTargetLevel: (targetLevel) => set({ targetLevel }),

  // Actions - UI state
  setIsMethodologyModalOpen: (isMethodologyModalOpen) => set({ isMethodologyModalOpen }),
  setCopiedImproved: (copiedImproved) => set({ copiedImproved }),
  setIsStartNewModalOpen: (isStartNewModalOpen) => set({ isStartNewModalOpen }),

  // Actions - View state
  setHasAnalysed: (hasAnalysed) => set({ hasAnalysed }),

  // Actions - Analysis results
  setDetectedAcronyms: (detectedAcronyms) => set({ detectedAcronyms }),
  setDetectedLongSentences: (detectedLongSentences) => set({ detectedLongSentences }),

  // Compound actions
  resetAnalysis: () =>
    set({
      metrics: null,
      detectedAcronyms: [],
      detectedLongSentences: [],
      hasAnalysed: false,
    }),

  resetAll: () =>
    set({
      text: "",
      originalText: "",
      metrics: null,
      improvedVersion: "",
      improvedMetrics: null,
      changesMade: [],
      criticalChanges: [],
      replacements: [],
      detectedAcronyms: [],
      detectedLongSentences: [],
      hasAnalysed: false,
      isStartNewModalOpen: false,
    }),

  // Derived getters - these compute values from other state
  getAppState: () => {
    const { improvedVersion, hasAnalysed } = get();
    if (improvedVersion !== "") return "improved";
    if (hasAnalysed) return "analyzed";
    return "default";
  },

  getHasTextContent: () => {
    const { text } = get();
    let strippedText = text.replace(/<[^>]*>/g, "");
    strippedText = strippedText
      .replace(/&nbsp;/g, " ")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&");
    return strippedText.trim().length > 0;
  },

  getTargetGradeLevel: () => TARGET_GRADE_MAP[get().targetLevel],

  getDetectedJargon: () => get().metrics?.jargonWords ?? [],
}));
