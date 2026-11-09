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
export const extractPlainText = (html: string): string =>
  html
    .replaceAll(/<[^>]*>/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim();

/**
 * Plain-text view aligned with how the LLM interprets the input: tags stripped,
 * whitespace collapsed, AND HTML entities decoded. Use for blocklist matching
 * and PromptShield scanning — otherwise payloads like `&#105;gnore previous
 * instructions` bypass the literal substring blocklist while still decoding to
 * "ignore previous instructions" inside the model.
 */
export const extractPlainTextForSecurity = (html: string): string =>
  decodeHTML(extractPlainText(html));

/**
 * Converts plain text (with markdown-like conventions) to HTML.
 * Supports: paragraphs, bullet lists (* - +), numbered lists, headings (# ## ###).
 */
export const convertTextToHTML = (textContent: string): string => {
  const paragraphs = textContent.split(/\n\n+/u);

  return paragraphs
    .map((para) => {
      const trimmed = para.trim();

      if (!trimmed) {
        return "";
      }

      if (/^[*\-+]\s/u.test(trimmed)) {
        const items = trimmed.split(/\n/u).filter((line) => line.trim());

        const listItems = items
          .map((item) => {
            const content = item.replace(/^[*\-+]\s+/u, "");

            return `<li>${content}</li>`;
          })
          .join("");

        return `<ul>${listItems}</ul>`;
      } else if (/^\d+\.\s/u.test(trimmed)) {
        const items = trimmed.split(/\n/u).filter((line) => line.trim());

        const listItems = items
          .map((item) => {
            const content = item.replace(/^\d+\.\s+/u, "");

            return `<li>${content}</li>`;
          })
          .join("");

        return `<ol>${listItems}</ol>`;
      } else if (trimmed.startsWith("#")) {
        const match = /^(?<hashes>#{1,3})\s+(?<content>.+)$/u.exec(trimmed);

        if (match?.groups !== undefined) {
          const { content, hashes } = match.groups;
          const level = hashes?.length ?? 1;

          return `<h${level}>${content}</h${level}>`;
        }
      }

      return `<p>${trimmed.replaceAll("\n", "<br>")}</p>`;
    })
    .join("");
};
