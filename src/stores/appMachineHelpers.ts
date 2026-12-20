import { Schema } from "effect";
import sanitizeHtml from "sanitize-html";

import type { ChangeType } from "../lib/changeTypes";
import { convertTextToHTML } from "../lib/htmlUtils";
import { SANITIZE_HTML_DISPLAY_OPTIONS } from "../lib/sanitizeHtmlConfig";
import { errorInstanceSchema, improvedOutputSchema } from "../lib/schema";
import { calculateReadability, runAnalysis } from "../utils/textAnalysis";
import type { AppContext, AppSeed } from "./appMachineTypes";

export const emptyContext = (): AppContext => ({
  changesMade: [],
  detectedAcronyms: [],
  detectedLongSentences: [],
  improvedMetrics: null,
  improvedVersion: "",
  metrics: null,
  originalText: "",
  replacements: [],
  submittedText: "",
  text: "",
});

const stripped = (value: string) =>
  sanitizeHtml(value, { allowedAttributes: {}, allowedTags: [] }).trim();

export const hasDraftText = (value: string) => stripped(value).length > 0;

export const analysisOf = (text: string) => {
  const result = runAnalysis(text);

  return {
    detectedAcronyms: result.detectedAcronyms,
    detectedLongSentences: result.detectedLongSentences,
    metrics: result.metrics,
    text,
  };
};

export const contextFromSeed = (seed: AppSeed): AppContext => ({
  ...emptyContext(),
  changesMade: seed.changesMade ?? [],
  detectedAcronyms: seed.detectedAcronyms ?? [],
  detectedLongSentences: seed.detectedLongSentences ?? [],
  improvedMetrics: seed.improvedMetrics === undefined ? null : seed.improvedMetrics,
  improvedVersion: seed.improvedVersion ?? "",
  metrics: seed.metrics === undefined ? null : seed.metrics,
  originalText: seed.originalText ?? "",
  replacements: seed.replacements ?? [],
  submittedText: seed.originalText ?? "",
  text: seed.text ?? "",
});

export const uniqueChanges = (changes: readonly ChangeType[]): ChangeType[] => {
  const seen = new Set<ChangeType>();
  const unique: ChangeType[] = [];

  for (const change of changes) {
    if (seen.has(change)) {
      continue;
    }

    seen.add(change);
    unique.push(change);
  }

  return unique;
};

export const improvedHtml = (raw: string) => {
  const sanitized = sanitizeHtml(raw, SANITIZE_HTML_DISPLAY_OPTIONS);

  if (!sanitized.includes("<p>") && !sanitized.includes("<h")) {
    return convertTextToHTML(sanitized);
  }

  return sanitized;
};

const doneEventSchema = Schema.Struct({
  output: improvedOutputSchema,
});

const failureEventSchema = Schema.Struct({
  error: errorInstanceSchema,
});

export const decodeDone = Schema.decodeUnknownResult(doneEventSchema);

export const decodeFailure = Schema.decodeUnknownResult(failureEventSchema);

export const improvedCommit = (
  submittedText: string,
  output: {
    changesMade: readonly ChangeType[];
    improvedText: string;
    replacements: AppContext["replacements"];
  }
) => {
  const improvedVersion = improvedHtml(output.improvedText);

  return {
    changesMade: uniqueChanges(output.changesMade),
    improvedMetrics: calculateReadability(improvedVersion),
    improvedVersion,
    originalText: submittedText,
    replacements: output.replacements,
    text: submittedText,
  };
};
