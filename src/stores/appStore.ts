import sanitizeHtml from "sanitize-html";
import { create } from "zustand";

import type { ChangeType } from "../lib/changeTypes";
import { convertTextToHTML } from "../lib/htmlUtils";
import { SANITIZE_HTML_DISPLAY_OPTIONS } from "../lib/sanitizeHtmlConfig";
import type { ImprovedVersionPayload, Replacement } from "../lib/types";
import { calculateReadability, runAnalysis } from "../utils/textAnalysis";
import type { ReadabilityMetrics } from "../utils/textAnalysis";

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
  changesMade: ChangeType[];
  replacements: Replacement[];

  // Analysis results (only those not derivable from metrics)
  detectedAcronyms: string[];
  detectedLongSentences: string[];

  // Basic setters
  setText: (text: string) => void;

  // Business logic actions
  analyseText: () => void;
  setImprovedFromAPIResponse: (data: ImprovedVersionPayload) => void;
  updateImprovedContent: (content: string) => void;

  // Compound actions
  resetAnalysis: () => void;
  resetAll: () => void;

  // Derived getters
  getHasTextContent: () => boolean;
}

export const useAppStore = create<AppStore>((set, get) => ({
  analyseText: () => {
    const { text } = get();

    const strippedText = sanitizeHtml(text, {
      allowedAttributes: {},
      allowedTags: [],
    });

    if (strippedText.trim().length === 0) {
      return;
    }

    const result = runAnalysis(text, document);
    set({
      detectedAcronyms: result.detectedAcronyms,
      detectedLongSentences: result.detectedLongSentences,
      metrics: result.metrics,
    });
  },
  changesMade: [],
  detectedAcronyms: [],
  detectedLongSentences: [],
  getHasTextContent: () => {
    const { text } = get();

    const strippedText = sanitizeHtml(text, {
      allowedAttributes: {},
      allowedTags: [],
    });

    return strippedText.trim().length > 0;
  },
  improvedMetrics: null,
  improvedVersion: "",
  metrics: null,
  originalText: "",
  replacements: [],
  resetAll: () => {
    set({
      changesMade: [],
      detectedAcronyms: [],
      detectedLongSentences: [],
      improvedMetrics: null,
      improvedVersion: "",
      metrics: null,
      originalText: "",
      replacements: [],
      text: "",
      viewStep: "default",
    });
  },
  resetAnalysis: () => {
    set({
      detectedAcronyms: [],
      detectedLongSentences: [],
      metrics: null,
    });
  },
  setImprovedFromAPIResponse: (data) => {
    const { text } = get();

    if (!data.improvedText) {
      return;
    }

    // Sanitize LLM output to prevent XSS from prompt-injection-manipulated content
    const sanitizedImproved = sanitizeHtml(data.improvedText, SANITIZE_HTML_DISPLAY_OPTIONS);

    let improvedHTML = sanitizedImproved;

    if (!improvedHTML.includes("<p>") && !improvedHTML.includes("<h")) {
      improvedHTML = convertTextToHTML(sanitizedImproved);
    }

    const newMetrics = calculateReadability(improvedHTML, document);

    set({
      changesMade: data.changesMade ?? [],
      improvedMetrics: newMetrics,
      improvedVersion: improvedHTML,
      originalText: text,
      replacements: data.replacements ?? [],
      viewStep: "improved",
    });
  },
  // setText also keeps view/analysis in sync: clear analysis when text empty
  setText: (newText) => {
    const hasContent =
      sanitizeHtml(newText, { allowedAttributes: {}, allowedTags: [] }).trim().length > 0;

    if (hasContent) {
      set({ text: newText });
    } else {
      set({ detectedAcronyms: [], detectedLongSentences: [], metrics: null, text: newText });
    }
  },
  setViewStep: (viewStep) => {
    set({ viewStep });
  },
  text: "",
  updateImprovedContent: (content) => {
    const newMetrics = calculateReadability(content, document);
    set({
      improvedMetrics: newMetrics,
      improvedVersion: content,
    });
  },
  viewStep: "default" satisfies ViewStep,
}));
