import { scan } from "@promptshield/core";

import { extractPlainTextForSecurity } from "../src/lib/htmlUtils.js";
import {
  containsBlocklistedPhrase,
  containsInjectionPattern,
} from "../src/lib/promptInjectionBlocklist.js";
import type { GenerateImprovedRequest } from "../src/lib/types.js";
import { runAnalysis } from "../src/utils/textAnalysis.js";

/** Build request for LLM from API payload. Only includes fields used in the prompt. */
export function buildFullRequestFromHtmlText(htmlText: string): GenerateImprovedRequest {
  const { metrics, detectedAcronyms } = runAnalysis(htmlText);

  return {
    htmlText,
    metrics: {
      acronyms: detectedAcronyms.map((acronym) => ({ acronym })),
      jargonWords: metrics.jargonWords,
      longSentences: metrics.longSentences,
    },
  };
}

export function runSecurityPreflight(htmlText: string, plainText: string): string | null {
  // Reject obvious prompt-injection phrases (plainText has HTML entities decoded
  // so that e.g. `&#105;gnore previous instructions` is matched).
  if (containsBlocklistedPhrase(plainText)) {
    return "Your text contains phrasing we can't process. Please rephrase and try again.";
  }

  // Reject structural injection (e.g. breaking out of <user_text> wrapper).
  // Run on the RAW htmlText — extractPlainText would strip the marker before the
  // regex check could see it.
  if (containsInjectionPattern(htmlText)) {
    return "Your text contains formatting we can't process. Please rephrase and try again.";
  }

  // PromptShield – reject content with invisible chars, BIDI, homoglyphs, etc.
  const shieldResult = scan(plainText, { stopOnFirstThreat: true });

  if (!shieldResult.isClean) {
    return "Your text contains characters we can't process. Please paste plain text only and remove any special or hidden characters, then try again.";
  }

  return null;
}

export const plainTextForSecurity = (htmlText: string) => extractPlainTextForSecurity(htmlText);
