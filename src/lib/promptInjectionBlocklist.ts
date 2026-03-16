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
];

export function containsBlocklistedPhrase(plainText: string): boolean {
  const lower = plainText.toLowerCase();
  return PROMPT_INJECTION_PHRASES.some((phrase) => lower.includes(phrase));
}
