/** Change-type enum values for structured AI output (derived from prompt guidelines). */
export const CHANGE_TYPE_VALUES = [
  "sentence_simplified",
  "active_voice",
  "paragraph_structure",
  "lists_used",
  "consistency",
  "jargon_replaced",
  "idioms_rephrased",
  "acronyms_expanded",
  "tone_maintained",
  "simpler_words",
  "signposting_added",
] as const;

export type ChangeType = (typeof CHANGE_TYPE_VALUES)[number];

/** Human-readable labels for UI. */
export const CHANGE_TYPE_LABELS: Record<ChangeType, string> = {
  acronyms_expanded: "Expanded acronyms on first use",
  active_voice: "Switched to active voice",
  consistency: "Clearer names, tenses, or pronouns",
  idioms_rephrased: "Rephrased or explained idioms",
  jargon_replaced: "Replaced or explained jargon",
  lists_used: "Used bullet or numbered lists",
  paragraph_structure: "Shortened or restructured paragraphs",
  sentence_simplified: "Simplified or shortened sentences",
  signposting_added: "Added signposting or transitions",
  simpler_words: "Simpler or fewer words",
  tone_maintained: "Kept professional tone",
};
