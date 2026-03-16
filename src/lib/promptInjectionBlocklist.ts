/**
 * Blocklist of obvious prompt-injection phrases (case-insensitive).
 * Used by the generate-improved API to reject user content that contains any of these.
 */
export const PROMPT_INJECTION_PHRASES = [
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
  /<\/user_text>/i, // attempt to close the <user_text> wrapper and inject instructions
];

export function containsInjectionPattern(plainText: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(plainText));
}
