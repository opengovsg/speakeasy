import sanitizeHtml from "sanitize-html";
import { create } from "zustand";

import type { ImprovedVersionPayload, Replacement } from "../lib/types";

import { type TargetLevel, TARGET_GRADE_MAP } from "../constants/targetAudience";
import { convertTextToHTML } from "../lib/htmlUtils";
import { SANITIZE_HTML_DISPLAY_OPTIONS } from "../lib/sanitizeHtmlConfig";
import { type ReadabilityMetrics, calculateReadability, runAnalysis } from "../utils/textAnalysis";

type ViewStep = "default" | "analyzed" | "improved";

/**
 * App store: data, view step, and business logic.
 * Views read viewStep and call setViewStep / analyseText / resetAll as needed (no props).
 */
interface AppStore {
  // View state: which screen we're on (set explicitly when navigating or when improved content arrives)
  viewStep: ViewStep;
  setViewStep: (step: ViewStep) => void;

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

  // Target settings (could be App state and passed down; kept here to avoid prop drilling)
  targetLevel: TargetLevel;

  // Analysis results (only those not derivable from metrics)
  detectedAcronyms: string[];
  detectedLongSentences: string[];

  // Basic setters
  setText: (text: string) => void;
  setTargetLevel: (level: TargetLevel) => void;

  // Business logic actions
  analyseText: () => void;
  setImprovedFromAPIResponse: (data: ImprovedVersionPayload) => void;
  updateImprovedContent: (content: string) => void;

  // Compound actions
  resetAnalysis: () => void;
  resetAll: () => void;

  // Derived getters
  getHasTextContent: () => boolean;
  getTargetGradeLevel: () => number;
  getDetectedJargon: () => string[];
}

export const useAppStore = create<AppStore>((set, get) => ({
  // View state
  viewStep: "default" satisfies ViewStep,
  setViewStep: (viewStep) => set({ viewStep }),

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

  // Initial state - Analysis results
  detectedAcronyms: [],
  detectedLongSentences: [],

  // Basic setters (setText also keeps view/analysis in sync: clear analysis when text empty)
  setText: (newText) => {
    const hasContent =
      sanitizeHtml(newText, { allowedTags: [], allowedAttributes: {} }).trim().length > 0;
    const cleared = !hasContent;
    set({
      text: newText,
      ...(cleared ? { metrics: null, detectedAcronyms: [], detectedLongSentences: [] } : {}),
    });
  },
  setTargetLevel: (targetLevel) => set({ targetLevel }),

  // Business logic actions
  analyseText: () => {
    const { text } = get();
    const strippedText = sanitizeHtml(text, {
      allowedTags: [],
      allowedAttributes: {},
    });
    if (strippedText.trim().length === 0) return;

    const result = runAnalysis(text, document);
    set({
      metrics: result.metrics,
      detectedAcronyms: result.detectedAcronyms,
      detectedLongSentences: result.detectedLongSentences,
    });
  },

  setImprovedFromAPIResponse: (data) => {
    const { text } = get();

    if (!data.improvedText) return;

    // Sanitize LLM output to prevent XSS from prompt-injection-manipulated content
    const sanitizedImproved = sanitizeHtml(data.improvedText, SANITIZE_HTML_DISPLAY_OPTIONS);

    let improvedHTML = sanitizedImproved;
    if (!improvedHTML.includes("<p>") && !improvedHTML.includes("<h")) {
      improvedHTML = convertTextToHTML(sanitizedImproved);
    }

    const newMetrics = calculateReadability(improvedHTML, document);

    set({
      viewStep: "improved",
      originalText: text,
      improvedVersion: improvedHTML,
      improvedMetrics: newMetrics,
      changesMade: data.changesMade ?? [],
      criticalChanges: data.criticalChanges ?? [],
      replacements: data.replacements ?? [],
    });
  },

  updateImprovedContent: (content) => {
    const newMetrics = calculateReadability(content, document);
    set({
      improvedVersion: content,
      improvedMetrics: newMetrics,
    });
  },

  // Compound actions
  resetAnalysis: () =>
    set({
      metrics: null,
      detectedAcronyms: [],
      detectedLongSentences: [],
    }),

  resetAll: () =>
    set({
      viewStep: "default",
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
    }),

  // Derived getters
  getHasTextContent: () => {
    const { text } = get();
    const strippedText = sanitizeHtml(text, {
      allowedTags: [],
      allowedAttributes: {},
    });
    return strippedText.trim().length > 0;
  },

  getTargetGradeLevel: () => TARGET_GRADE_MAP[get().targetLevel],

  getDetectedJargon: () => get().metrics?.jargonWords ?? [],
}));
