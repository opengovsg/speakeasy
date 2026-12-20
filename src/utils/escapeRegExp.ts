/**
 * Escapes characters that have special meaning in regular expressions
 */
export const escapeRegExp = (input: string): string =>
  input.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");
