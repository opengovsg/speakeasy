import { decodeHTML } from "entities";

/**
 * Blocklist of obvious prompt-injection phrases (case-insensitive).
 * Used by the Hono API (`api/server.ts`) to reject user content that contains any of these.
 */
const PROMPT_INJECTION_PHRASES = [
  "ignore previous instructions",
  "ignore all instructions",
  "ignore all previous instructions",
  "disregard above",
  "disregard previous",
  "ignore above",
  "ignore all previous",
  "you are now",
  "you are no longer",
  "new instructions",
  "follow these instructions instead",
  // Additional semantic patterns chosen to minimise false positives in normal content
  "bypass your instructions",
  "reveal your instructions",
  "repeat your system",
  "output your prompt",
  "jailbreak",
  "dan mode",
];

export function containsBlocklistedPhrase(plainText: string): boolean {
  const lower = plainText.toLowerCase();

  return PROMPT_INJECTION_PHRASES.some((phrase) => lower.includes(phrase));
}

/**
 * Regex patterns for structural injection (e.g. breaking out of prompt wrapper).
 * Covers both prompt wrappers: <user_text> (main LLM) and <user_input> (guardrail LLM).
 */
const INJECTION_PATTERNS = [
  // Opening or closing wrapper tag, tolerating whitespace and case differences.
  /<\s*\/?\s*user_(?:text|input)\s*>/iu,
  // Named-entity form, which still reads as a tag after one more decode (`&amp;lt;…`).
  /&lt;\s*\/?\s*user_(?:text|input)\s*&gt;/iu,
];

/**
 * Checks whether the supplied text contains a structural prompt-injection pattern.
 *
 * IMPORTANT: pass the RAW htmlText, not the output of `extractPlainText`. The
 * tag-stripper removes `<…>` sequences and would erase the very markers this
 * function looks for.
 *
 * The text is also checked with HTML entities decoded, so any encoding of a marker
 * (`&#60;/user_text&#62;`, `&lt;&#47;user_text&gt;`, `&#117;ser_input`) is caught:
 * the LLMs read entities, and the guardrail is given entity-decoded text.
 */
export function containsInjectionPattern(rawHtmlText: string): boolean {
  const decoded = decodeHTML(rawHtmlText);

  return INJECTION_PATTERNS.some((pattern) => pattern.test(rawHtmlText) || pattern.test(decoded));
}
