import type { Meta, StoryObj } from "@storybook/react";

import { type Replacement } from "../lib/types";
import { type ReadabilityMetrics } from "../utils/textAnalysis";
import { ImprovedView } from "./ImprovedView";

import { AppStoreProvider } from "../../.storybook/AppStoreDecorator";
import type { ChangeType } from "../lib/changeTypes";

const ORIGINAL_TEXT = `<p>To comply with DSS and WCAG, writers should explain each acronym the first time it appears and provide the DOI to facilitate a clear, accessible response.</p><p>Also note that the DOI must be surrendered to the correct authority when you return.</p>`;

const IMPROVED_TEXT = `<p>To comply with <strong>Digital Service Standards (DSS)</strong> and <strong>Web Content Accessibility Guidelines (WCAG)</strong>, writers should explain each acronym the first time it appears. Provide the <strong>Document of Identity</strong> (DOI) so the response stays clear and accessible.</p><p>Also note that the <strong>Document of Identity</strong> must be surrendered to the correct authority when you return.</p>`;

const detectedAcronyms = ["DSS", "WCAG", "DOI"];
const detectedLongSentences: string[] = [];

const metrics: ReadabilityMetrics = {
  gradeLevel: 4,
  readingEase: 38,
  wordCount: 140,
  sentenceCount: 4,
  avgWordsPerSentence: 35,
  avgSyllablesPerWord: 1.55,
  longSentences: 1,
  jargonWords: ["DOI"],
};

const improvedMetrics: ReadabilityMetrics = {
  gradeLevel: 3,
  readingEase: 62,
  wordCount: 150,
  sentenceCount: 4,
  avgWordsPerSentence: 37.5,
  avgSyllablesPerWord: 1.45,
  longSentences: 0,
  jargonWords: [],
};

const replacements: Replacement[] = [
  { type: "jargon", original: "DOI", replacement: "Document of Identity" },
  {
    type: "acronym",
    original: "DSS",
    replacement: "Digital Service Standards",
  },
  {
    type: "acronym",
    original: "WCAG",
    replacement: "Web Content Accessibility Guidelines",
  },
];

const changesMade: ChangeType[] = ["acronyms_expanded", "jargon_replaced", "simpler_words"];

const meta: Meta<typeof ImprovedView> = {
  title: "Views/ImprovedView",
  component: ImprovedView,
};

export default meta;

type Story = StoryObj<typeof meta>;

export const WithImprovedContent: Story = {
  parameters: {
    chromatic: { delay: 3000 },
  },
  render: () => (
    <AppStoreProvider
      seed={{
        viewStep: "improved",
        originalText: ORIGINAL_TEXT,
        improvedVersion: IMPROVED_TEXT,
        metrics,
        improvedMetrics,
        changesMade,
        replacements,
        detectedAcronyms,
        detectedLongSentences,
      }}
    >
      <ImprovedView />
    </AppStoreProvider>
  ),
};

