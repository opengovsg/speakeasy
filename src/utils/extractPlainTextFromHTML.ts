import { decodeHTML } from "entities";
import sanitizeHtml from "sanitize-html";

import { SANITIZE_HTML_ANALYSIS_OPTIONS } from "../lib/sanitizeHtmlConfig.js";

const BLOCK_ELEMENT_TAG_NAME_RE = /^(?:H[1-6]|P|LI|BLOCKQUOTE|DIV|UL|OL)$/u;

/**
 * Extracts plain text from HTML, preserving line breaks between block elements.
 * Use this for: readability analysis (sentence/word splitting + Flesch-Kincaid metrics).
 * For security preflight checks and `calculateGradeLevel` (plain-text only), use `htmlUtils.extractPlainText`.
 *
 * This version works in both browser and Node.js/Bun environments.
 *
 * Acceptance test:
 * - Input: "<h2>Travel tips</h2><p>Guidance...</p>"
 * - Output: "Travel tips\nGuidance..."
 * - NOT: "Travel tipsGuidance..." (no word merging)
 *
 * @param html - HTML string to extract text from
 * @param domParser - Optional DOM parser for browser environments. If not provided,
 *                    uses a regex-based approach suitable for testing.
 */
export const extractPlainTextFromHTML = (
  html: string,
  domParser?: {
    createElement: (tag: string) => { innerHTML: string; childNodes: NodeListOf<ChildNode> };
  }
): string => {
  // If DOM parser is provided (browser environment), use it
  if (domParser) {
    // Sanitize before assigning to innerHTML to avoid executing scripts or event handlers
    const safeHtml = sanitizeHtml(html, SANITIZE_HTML_ANALYSIS_OPTIONS);
    const tempDiv = domParser.createElement("div");
    tempDiv.innerHTML = safeHtml;

    const extractTextFromNode = (node: ChildNode): string => {
      // If it's a text node, return its content
      if (node.nodeType === 3) {
        // Node.TEXT_NODE = 3
        return node.textContent ?? "";
      }

      // If it's an element node
      if (node instanceof Element) {
        const element = node;
        const { tagName } = element;

        // Block elements should have newlines after them
        const isBlockElement = BLOCK_ELEMENT_TAG_NAME_RE.test(tagName);

        // BR is a special case - just newline
        if (tagName === "BR") {
          return "\n";
        }

        // Recursively process children
        let childText = "";

        for (const child of element.childNodes) {
          childText += extractTextFromNode(child);
        }

        // Add newline after block elements
        if (isBlockElement) {
          return `${childText}\n`;
        }

        return childText;
      }

      return "";
    };

    let plainText = "";

    for (const child of tempDiv.childNodes) {
      plainText += extractTextFromNode(child);
    }

    // Clean up excessive spaces on the same line, but preserve line breaks
    return (
      plainText
        .split("\n")
        .map((line) => line.replaceAll(/\s+/gu, " ").trim())
        .join("\n")
        // Max 2 consecutive line breaks
        .replaceAll(/\n{3,}/gu, "\n\n")
        .trim()
    );
  }

  // Regex-based fallback for non-browser environments (testing)
  let text = html;

  // Replace BR tags with newlines, then newlines after block elements (so structure is preserved after tag stripping)
  text = text.replaceAll(/<br\s*\/?>/giu, "\n");
  text = text.replaceAll(/<\/(?<tag>h[1-6]|p|li|blockquote|div|ul|ol)>/giu, "\n");

  // Strip all HTML tags using a well-tested sanitization library (handles malformed HTML, comments, etc.)
  text = sanitizeHtml(text, { allowedAttributes: {}, allowedTags: [] });

  // Decode HTML entities using a well-tested library (handles named, numeric, hex, corner cases)
  text = decodeHTML(text);

  // Clean up excessive spaces on the same line, but preserve line breaks
  return (
    text
      .split("\n")
      .map((line) => line.replaceAll(/\s+/gu, " ").trim())
      .join("\n")
      // Max 2 consecutive line breaks
      .replaceAll(/\n{3,}/gu, "\n\n")
      .trim()
  );
};
