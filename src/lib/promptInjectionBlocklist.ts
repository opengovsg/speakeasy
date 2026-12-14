/**
 * Blocklist of obvious prompt-injection phrases (case-insensitive).
 * Used by the Hono API (`src/server/app.ts`) to reject user content that contains any of these.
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

/** Regex patterns for structural injection (e.g. breaking out of prompt wrapper). */
const INJECTION_PATTERNS = [
  // Match closing or re-opening of the <user_text> wrapper, tolerating whitespace
  // and case differences. Must be run on the RAW htmlText — extractPlainText strips
  // any `<…>` sequence (including bare `</user_text>`), so this regex is a no-op on
  // tag-stripped input.
  /<\s*\/\s*user_text\s*>/iu,
  /<\s*user_text\s*>/iu,
  // HTML-entity-encoded variants that survive tag stripping and decode in the LLM.
  /&lt;\s*\/\s*user_text\s*&gt;/iu,
  /&lt;\s*user_text\s*&gt;/iu,
];

/**
 * Checks whether the supplied text contains a structural prompt-injection pattern.
 *
 * IMPORTANT: pass the RAW htmlText, not the output of `extractPlainText`. The
 * tag-stripper removes `<…>` sequences and would erase the very markers this
 * function looks for.
 */
export function containsInjectionPattern(rawHtmlText: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(rawHtmlText));
}
