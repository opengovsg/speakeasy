import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { Result } from "effect";

import { escapeRegExp } from "../utils/textAnalysis";

export interface HighlightData {
  readonly longSentences: readonly string[];
  readonly acronyms: readonly string[];
}

// Create decorations by walking through the document
export const createDecorations = (
  doc: ProseMirrorNode,
  { longSentences, acronyms }: HighlightData
): DecorationSet => {
  const decorations: Decoration[] = [];

  // Collect all text with positions for cross-node matching (long sentences)
  let fullText = "";
  const positionMap: { textIndex: number; docPos: number }[] = [];

  doc.descendants((node, pos) => {
    if (node.isText && node.text !== undefined && node.text.length > 0) {
      const startTextIndex = fullText.length;

      // Map each character position
      for (let i = 0; i < node.text.length; i += 1) {
        positionMap.push({ docPos: pos + i, textIndex: startTextIndex + i });
      }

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

  const paintMatches = (
    pattern: string,
    flags: string,
    className: string,
    subject: string,
    label: string
  ) => {
    const matched = Result.try({
      catch: () => subject,
      try: () => {
        const regex = new RegExp(pattern, flags);
        let match;

        while ((match = regex.exec(fullText)) !== null) {
          const fromTextIndex = match.index;
          const toTextIndex = match.index + match[0].length;
          const fromDocPos = textIndexToDocPos(fromTextIndex);
          const toDocPos = textIndexToDocPos(toTextIndex - 1);

          if (fromDocPos >= 0 && toDocPos >= 0) {
            decorations.push(
              Decoration.inline(fromDocPos, toDocPos + 1, {
                class: className,
              })
            );
          }
        }
      },
    });

    if (Result.isFailure(matched)) {
      console.warn(`Invalid regex for ${label}:`, matched.failure);
    }
  };

  // 1. Long Sentences (Blue Underline) - may span multiple nodes
  for (const sentence of longSentences) {
    if (sentence.length === 0) {
      continue;
    }

    // Normalize whitespace for matching
    const normalizedSentence = sentence.trim().replaceAll(/\s+/gu, " ");
    const pattern = escapeRegExp(normalizedSentence).replaceAll("\\ ", "\\s+");

    paintMatches(pattern, "giu", "long-sentence-underline", sentence, "long sentence");
  }

  // 2. Acronyms (Yellow Highlight) - single words with word boundaries
  for (const acronym of acronyms) {
    if (acronym.length === 0) {
      continue;
    }

    paintMatches(`\\b${escapeRegExp(acronym)}\\b`, "gu", "acronym-highlight", acronym, "acronym");
  }

  return DecorationSet.create(doc, decorations);
};
