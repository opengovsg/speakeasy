import { create } from "zustand";
import sanitizeHtml from "sanitize-html";
import {
  type ReadabilityMetrics,
  extractPlainTextFromHTML,
  getSentences,
  getWords,
  calculateReadability,
} from "../utils/textAnalysis";
import { isAcronym } from "../utils/acronyms";
import { allWhitelistedWords } from "../utils/allWhitelistedWords";

// Types
type AppState = "default" | "analyzed" | "improved";
type TargetLevel = "professionals" | "general" | "widest";

interface Replacement {
  type: "jargon" | "acronym";
  original: string;
  replacement: string;
  reason: string;
}

// API response type for improved version
interface ImprovedAPIResponse {
  improvedText: string;
  changesMade?: string[];
  criticalChanges?: string[];
  replacements?: Replacement[];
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

  // Target settings
  targetLevel: TargetLevel;

  // View state
  isShowingAnalysis: boolean; // renamed from hasAnalysed for clarity

  // Analysis results (only those not derivable from metrics)
  detectedAcronyms: string[];
  detectedLongSentences: string[];

  // Basic setters
  setText: (text: string) => void;
  setTargetLevel: (level: TargetLevel) => void;

  // Business logic actions
  analyseText: () => void;
  setImprovedFromAPIResponse: (data: ImprovedAPIResponse) => void;
  updateImprovedContent: (content: string) => void;
  goBackToEdit: () => void;

  // Compound actions
  resetAnalysis: () => void;
  resetAll: () => void;

  // Derived getters
  getAppState: () => AppState;
  getHasTextContent: () => boolean;
  getTargetGradeLevel: () => number;
  getDetectedJargon: () => string[];
}

// Helper to convert plain text to HTML
const convertTextToHTML = (textContent: string): string => {
  const paragraphs = textContent.split(/\n\n+/);

  return paragraphs
    .map((para) => {
      const trimmed = para.trim();
      if (!trimmed) return "";

      if (trimmed.match(/^[*\-+]\s/)) {
        const items = trimmed.split(/\n/).filter((line) => line.trim());
        const listItems = items
          .map((item) => {
            const content = item.replace(/^[*\-+]\s+/, "");
            return `<li>${content}</li>`;
          })
          .join("");
        return `<ul>${listItems}</ul>`;
      } else if (trimmed.match(/^\d+\.\s/)) {
        const items = trimmed.split(/\n/).filter((line) => line.trim());
        const listItems = items
          .map((item) => {
            const content = item.replace(/^\d+\.\s+/, "");
            return `<li>${content}</li>`;
          })
          .join("");
        return `<ol>${listItems}</ol>`;
      } else if (trimmed.startsWith("#")) {
        const match = trimmed.match(/^(#{1,3})\s+(.+)$/);
        if (match) {
          const level = match[1].length;
          const content = match[2];
          return `<h${level}>${content}</h${level}>`;
        }
      }

      return `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
    })
    .join("");
};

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

  // Initial state - View state
  isShowingAnalysis: false,

  // Initial state - Analysis results
  detectedAcronyms: [],
  detectedLongSentences: [],

  // Basic setters
  setText: (text) => set({ text }),
  setTargetLevel: (targetLevel) => set({ targetLevel }),

  // Business logic actions
  analyseText: () => {
    const { text } = get();

    // Check if there's actual text content
    const strippedText = sanitizeHtml(text, {
      allowedTags: [],
      allowedAttributes: {},
    });
    if (strippedText.trim().length === 0) return;

    const plainText = extractPlainTextFromHTML(text, document);
    const results = calculateReadability(text, document);

    // Get sentences and words for analysis
    const sentences = getSentences(plainText);
    const words = getWords(plainText);

    // Detect acronyms
    const acronyms = new Set<string>();
    words.forEach((word) => {
      const cleanWord = word.replace(/[^a-zA-Z&]/g, "");
      if (isAcronym(cleanWord, allWhitelistedWords)) {
        acronyms.add(cleanWord);
      }
    });

    // Get long sentences (20+ words)
    const longSents = sentences.filter((s) => getWords(s).length >= 20);

    set({
      metrics: results,
      detectedAcronyms: Array.from(acronyms).sort(),
      detectedLongSentences: longSents,
      isShowingAnalysis: true,
    });
  },

  setImprovedFromAPIResponse: (data) => {
    const { text } = get();

    if (!data.improvedText) return;

    let improvedHTML = data.improvedText;
    if (!improvedHTML.includes("<p>") && !improvedHTML.includes("<h")) {
      improvedHTML = convertTextToHTML(data.improvedText);
    }

    const newMetrics = calculateReadability(improvedHTML, document);

    set({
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

  goBackToEdit: () => set({ isShowingAnalysis: false }),

  // Compound actions
  resetAnalysis: () =>
    set({
      metrics: null,
      detectedAcronyms: [],
      detectedLongSentences: [],
      isShowingAnalysis: false,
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
      isShowingAnalysis: false,
    }),

  // Derived getters
  getAppState: () => {
    const { improvedVersion, isShowingAnalysis } = get();
    if (improvedVersion !== "") return "improved";
    if (isShowingAnalysis) return "analyzed";
    return "default";
  },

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
