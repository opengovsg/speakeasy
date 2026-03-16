import type { IOptions } from "sanitize-html";

/**
 * Single source of truth for allowed HTML across the app.
 * Used when sanitizing LLM output for display and when parsing HTML for readability analysis.
 */
export const ALLOWED_TAGS = [
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "a",
  "blockquote",
  "br",
  "div",
] as const;

/** Options for sanitizing HTML that will be displayed (e.g. LLM-improved content). Allows links with href/title. */
export const SANITIZE_HTML_DISPLAY_OPTIONS: IOptions = {
  allowedTags: [...ALLOWED_TAGS],
  allowedAttributes: { a: ["href", "title"] },
  allowedSchemes: ["http", "https", "mailto"],
};

/** Options for sanitizing HTML before parsing (e.g. readability analysis). Structure only; no link attributes needed. */
export const SANITIZE_HTML_ANALYSIS_OPTIONS: IOptions = {
  allowedTags: [...ALLOWED_TAGS],
  allowedAttributes: {},
};
