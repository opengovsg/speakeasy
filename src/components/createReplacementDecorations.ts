import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import type { Replacement } from "../lib/types";
import { escapeRegExp } from "../utils/textAnalysis";

export interface ReplacementHighlightData {
  readonly replacements: readonly Replacement[];
  readonly originalContent: string;
}

// Create decorations by walking through the document
export const createReplacementDecorations = (
  doc: ProseMirrorNode,
  { replacements }: ReplacementHighlightData
): DecorationSet => {
  // Collect all text with positions
  let fullText = "";
  const positionMap: { textIndex: number; docPos: number }[] = [];

  doc.descendants((node, pos) => {
    if (node.isText && node.text !== undefined && node.text.length > 0) {
      const startTextIndex = fullText.length;
      positionMap.push(
        ...Array.from({ length: node.text.length }, (_, i) => ({
          docPos: pos + i,
          textIndex: startTextIndex + i,
        }))
      );
      fullText += node.text;
    }

    return true;
  });

  // Helper to convert text index to document position
  const textIndexToDocPos = (textIndex: number): number => {
    const entry = positionMap[textIndex];

    if (entry === undefined) {
      return -1;
    }

    return entry.docPos;
  };

  const improvedPlain = fullText;

  // Find every occurrence of each replacement's new text in the improved document and highlight it
  interface HighlightRange {
    start: number;
    end: number;
    replacement: Replacement;
  }

  // \b after ")" etc. doesn't match (both ")" and following space are non-word). Use lookahead/lookbehind instead.
  const rangesToHighlight = replacements.flatMap((replacement) => {
    const replacementWord = replacement.replacement;

    if (replacementWord.length === 0) {
      return [];
    }

    const escaped = escapeRegExp(replacementWord);
    const regex = new RegExp(`(?<=^|[^\\w])${escaped}(?=[^\\w]|$)`, "giu");
    const ranges: HighlightRange[] = [];
    let match;

    while ((match = regex.exec(improvedPlain)) !== null) {
      ranges.push({
        end: match.index + match[0].length,
        replacement,
        start: match.index,
      });
    }

    return ranges;
  });

  const decorationsList = rangesToHighlight.flatMap((range) => {
    const fromDocPos = textIndexToDocPos(range.start);
    const toDocPos = textIndexToDocPos(range.end - 1);

    if (fromDocPos < 0 || toDocPos < 0) {
      return [];
    }

    const tooltipText =
      range.replacement.type === "jargon"
        ? `Replaced "${range.replacement.original}"`
        : `Expanded from "${range.replacement.original}"`;

    return [
      Decoration.inline(fromDocPos, toDocPos + 1, {
        class: "replacement-highlight",
        "data-tooltip": tooltipText,
      }),
    ];
  });

  return DecorationSet.create(doc, decorationsList);
};
