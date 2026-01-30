/**
 * Single source of truth for HTML tags allowed in improved text, analysis view, and rich editor.
 * Used for DOMPurify sanitization (ImprovedVersionViewer + API) and editor toolbar (RichTextEditor).
 * AnalysisTextViewer / TipTap schema should stay aligned with this list.
 * First four entries (p, h1, h2, h3) are used as block-level options in the editor toolbar.
 */
export const ALLOWED_HTML_TAGS = [
  "p",
  "h1",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "br",
] as const;

export type AllowedHtmlTag = (typeof ALLOWED_HTML_TAGS)[number];

/** Block-level tags for the rich editor toolbar; derived from ALLOWED_HTML_TAGS. */
export const EDITOR_BLOCK_TAGS = ALLOWED_HTML_TAGS.slice(0, 4) as unknown as readonly [
  "p",
  "h1",
  "h2",
  "h3",
];

export type EditorBlockTag = (typeof EDITOR_BLOCK_TAGS)[number];
