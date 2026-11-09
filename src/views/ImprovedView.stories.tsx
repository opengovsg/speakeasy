import type { Meta, StoryObj } from "@storybook/react";

import { AppStoreProvider } from "../../.storybook/AppStoreDecorator";
import { DEMO_TEXT } from "../constants/demoContent";
import type { ChangeType } from "../lib/changeTypes";
import type { Replacement } from "../lib/types";
import type { ReadabilityMetrics } from "../utils/textAnalysis";
import { ImprovedView } from "./ImprovedView";

const ORIGINAL_TEXT = `${DEMO_TEXT}<p>To comply with <strong>DSS</strong> and <strong>WCAG</strong>, writers should explain each acronym the first time it appears, use shorter sentences where possible, and keep paragraphs structured so readers can skim and still understand the key message.</p><p>When you mention a <strong>Document of Identity</strong>, introduce it clearly first and then use the abbreviation <strong>DOI</strong> consistently. Readers should be able to find where the DOI is submitted and what happens to it after approval without hunting through long blocks of text.</p>`;

const IMPROVED_TEXT = `${DEMO_TEXT}<p>To comply with <strong>Digital Service Standards (DSS)</strong> and <strong>Web Content Accessibility Guidelines (WCAG)</strong>, explain each acronym the first time it appears, reduce unnecessary jargon, and use sentence structures that help readers understand the purpose and next steps quickly.</p><p>Use the term <strong>Document of Identity</strong> once, then refer to it as <strong>DOI</strong> throughout the rest of the document. Ensure the instructions clearly describe what the DOI is, how it is provided, and what the reader must do after returning.</p><p>Also add signposting so readers can locate the DOI section fast, and keep paragraphs short to improve comprehension and accessibility.</p>`;

const detectedAcronyms = ["DSS", "WCAG", "DOI"];
const detectedLongSentences: string[] = [];

const metrics: ReadabilityMetrics = {
  avgSyllablesPerWord: 1.55,
  avgWordsPerSentence: 35,
  gradeLevel: 4,
  jargonWords: ["DOI"],
  longSentences: 1,
  readingEase: 38,
  sentenceCount: 4,
  wordCount: 140,
};

const improvedMetrics: ReadabilityMetrics = {
  avgSyllablesPerWord: 1.45,
  avgWordsPerSentence: 37.5,
  gradeLevel: 3,
  jargonWords: [],
  longSentences: 0,
  readingEase: 62,
  sentenceCount: 4,
  wordCount: 150,
};

const replacements: Replacement[] = [
  { original: "DOI", replacement: "Document of Identity", type: "jargon" },
  {
    original: "DSS",
    replacement: "Digital Service Standards",
    type: "acronym",
  },
  {
    original: "WCAG",
    replacement: "Web Content Accessibility Guidelines",
    type: "acronym",
  },
];

const changesMade: ChangeType[] = ["acronyms_expanded", "jargon_replaced", "simpler_words"];

const meta: Meta<typeof ImprovedView> = {
  component: ImprovedView,
  title: "Views/ImprovedView",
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
        changesMade,
        detectedAcronyms,
        detectedLongSentences,
        improvedMetrics,
        improvedVersion: IMPROVED_TEXT,
        metrics,
        originalText: ORIGINAL_TEXT,
        replacements,
        viewStep: "improved",
      }}
    >
      <ImprovedView />
    </AppStoreProvider>
  ),
};
