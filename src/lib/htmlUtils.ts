/**
 * Extracts plain text from HTML by stripping all tags and normalizing whitespace.
 */
export const extractPlainText = (html: string): string => {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};
