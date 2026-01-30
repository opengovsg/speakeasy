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

  // Target settings
  targetGradeLevel: number;
  targetLevel: TargetLevel;

  // UI state
  isMethodologyModalOpen: boolean;
  copiedImproved: boolean;
  isStartNewModalOpen: boolean;

  // Analysis results
  detectedJargon: string[];
  detectedAcronyms: string[];
  detectedLongSentences: string[];

  // App state tracking
  hasAnalysed: boolean;
  showImprovedEditor: boolean;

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

  // Actions - Analysis results
  setDetectedJargon: (jargon: string[]) => void;
  setDetectedAcronyms: (acronyms: string[]) => void;
  setDetectedLongSentences: (sentences: string[]) => void;

  // Actions - App state
  setHasAnalysed: (hasAnalysed: boolean) => void;
  setShowImprovedEditor: (show: boolean) => void;

  // Compound actions
  resetAnalysis: () => void;
  resetAll: () => void;

  // Computed getters (as functions since zustand doesn't have native computed)
  getAppState: () => AppState;
  getHasTextContent: () => boolean;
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
  targetGradeLevel: 8, // Default to Secondary 1-2 (general public)
  targetLevel: "general",

  // Initial state - UI
  isMethodologyModalOpen: false,
  copiedImproved: false,
  isStartNewModalOpen: false,

  // Initial state - Analysis results
  detectedJargon: [],
  detectedAcronyms: [],
  detectedLongSentences: [],

  // Initial state - App state tracking
  hasAnalysed: false,
  showImprovedEditor: false,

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
  setTargetLevel: (level) => {
    const gradeMap: Record<TargetLevel, number> = {
      professionals: 13, // University (minimum)
      general: 8, // Secondary 1-2 (grades 7-8)
      widest: 6, // Primary 4-6 (grades 4-6)
    };
    set({ targetLevel: level, targetGradeLevel: gradeMap[level] });
  },

  // Actions - UI state
  setIsMethodologyModalOpen: (isMethodologyModalOpen) => set({ isMethodologyModalOpen }),
  setCopiedImproved: (copiedImproved) => set({ copiedImproved }),
  setIsStartNewModalOpen: (isStartNewModalOpen) => set({ isStartNewModalOpen }),

  // Actions - Analysis results
  setDetectedJargon: (detectedJargon) => set({ detectedJargon }),
  setDetectedAcronyms: (detectedAcronyms) => set({ detectedAcronyms }),
  setDetectedLongSentences: (detectedLongSentences) => set({ detectedLongSentences }),

  // Actions - App state
  setHasAnalysed: (hasAnalysed) => set({ hasAnalysed }),
  setShowImprovedEditor: (showImprovedEditor) => set({ showImprovedEditor }),

  // Compound actions
  resetAnalysis: () =>
    set({
      metrics: null,
      detectedJargon: [],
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
      detectedJargon: [],
      detectedAcronyms: [],
      detectedLongSentences: [],
      hasAnalysed: false,
      showImprovedEditor: false,
      isStartNewModalOpen: false,
    }),

  // Computed getters
  getAppState: () => {
    const { showImprovedEditor, hasAnalysed } = get();
    if (showImprovedEditor) return "improved";
    if (hasAnalysed) return "analyzed";
    return "default";
  },

  getHasTextContent: () => {
    const { text } = get();
    let strippedText = text.replace(/<[^>]*>/g, "");
    strippedText = strippedText
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    return strippedText.trim().length > 0;
  },
}));
