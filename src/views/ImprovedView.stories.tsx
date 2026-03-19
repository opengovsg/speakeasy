import type { Meta, StoryObj } from "@storybook/react";

import { type Replacement } from "../lib/types";
import { type ReadabilityMetrics } from "../utils/textAnalysis";
import { ImprovedView } from "./ImprovedView";
import { DEMO_TEXT } from "../constants/demoContent";

import { AppStoreProvider } from "../../.storybook/AppStoreDecorator";
import type { ChangeType } from "../lib/changeTypes";

const ORIGINAL_TEXT = `${DEMO_TEXT}<p>To comply with <strong>DSS</strong> and <strong>WCAG</strong>, writers should explain each acronym the first time it appears, use shorter sentences where possible, and keep paragraphs structured so readers can skim and still understand the key message.</p><p>When you mention a <strong>Document of Identity</strong>, introduce it clearly first and then use the abbreviation <strong>DOI</strong> consistently. Readers should be able to find where the DOI is submitted and what happens to it after approval without hunting through long blocks of text.</p>`;

const IMPROVED_TEXT = `${DEMO_TEXT}<p>To comply with <strong>Digital Service Standards (DSS)</strong> and <strong>Web Content Accessibility Guidelines (WCAG)</strong>, explain each acronym the first time it appears, reduce unnecessary jargon, and use sentence structures that help readers understand the purpose and next steps quickly.</p><p>Use the term <strong>Document of Identity</strong> once, then refer to it as <strong>DOI</strong> throughout the rest of the document. Ensure the instructions clearly describe what the DOI is, how it is provided, and what the reader must do after returning.</p><p>Also add signposting so readers can locate the DOI section fast, and keep paragraphs short to improve comprehension and accessibility.</p>`;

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

