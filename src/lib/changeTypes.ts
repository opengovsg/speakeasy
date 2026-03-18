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
  sentence_simplified: "Simplified or shortened sentences",
  active_voice: "Switched to active voice",
  paragraph_structure: "Shortened or restructured paragraphs",
  lists_used: "Used bullet or numbered lists",
  consistency: "Clearer names, tenses, or pronouns",
  jargon_replaced: "Replaced or explained jargon",
  idioms_rephrased: "Rephrased or explained idioms",
  acronyms_expanded: "Expanded acronyms on first use",
  tone_maintained: "Kept professional tone",
  simpler_words: "Simpler or fewer words",
  signposting_added: "Added signposting or transitions",
};
