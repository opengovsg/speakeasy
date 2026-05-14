import { decodeHTML } from "entities";

/**
 * Extracts plain text from HTML by stripping all tags and normalizing whitespace.
 * Use this for: validation and `calculateGradeLevel` (plain-text only).
 * For readability analysis with block-structure preservation, use
 * textAnalysis.extractPlainTextFromHTML instead.
 *
 * Note: this does NOT decode HTML entities. For security preflight (blocklist /
 * PromptShield) use `extractPlainTextForSecurity`, which decodes entities so the
 * scan sees what the LLM will see.
 */
export const extractPlainText = (html: string): string => {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

/**
 * Plain-text view aligned with how the LLM interprets the input: tags stripped,
 * whitespace collapsed, AND HTML entities decoded. Use for blocklist matching
 * and PromptShield scanning — otherwise payloads like `&#105;gnore previous
 * instructions` bypass the literal substring blocklist while still decoding to
 * "ignore previous instructions" inside the model.
 */
export const extractPlainTextForSecurity = (html: string): string => {
  return decodeHTML(extractPlainText(html));
};

/**
 * Converts plain text (with markdown-like conventions) to HTML.
 * Supports: paragraphs, bullet lists (* - +), numbered lists, headings (# ## ###).
 */
export const convertTextToHTML = (textContent: string): string => {
  const paragraphs = textContent.split(/\n\n+/);

  return paragraphs
    .map((para) => {
      const trimmed = para.trim();
      if (!trimmed) return "";

      if (trimmed.match(/^[*\-+]\s/)) {
        const items = trimmed.split(/\n/).filter((line) => line.trim());
        const listItems = items
          .map((item) => {
            const content = item.replace(/^[*\-+]\s+/, "");
            return `<li>${content}</li>`;
          })
          .join("");
        return `<ul>${listItems}</ul>`;
      } else if (trimmed.match(/^\d+\.\s/)) {
        const items = trimmed.split(/\n/).filter((line) => line.trim());
        const listItems = items
          .map((item) => {
            const content = item.replace(/^\d+\.\s+/, "");
            return `<li>${content}</li>`;
          })
          .join("");
        return `<ol>${listItems}</ol>`;
      } else if (trimmed.startsWith("#")) {
        const match = trimmed.match(/^(#{1,3})\s+(.+)$/);
        if (match) {
          const level = match[1].length;
          const content = match[2];
          return `<h${level}>${content}</h${level}>`;
        }
      }

      return `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
    })
    .join("");
};
