import { useEffect, useRef } from "react";
import { Extension } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { useBaseEditor } from "../hooks/useBaseEditor";

// TipTap schema (StarterKit + heading levels 1–3) aligns with ALLOWED_HTML_TAGS in lib/allowedHtmlTags.ts

interface HighlightData {
  jargonWords: string[];
  longSentences: string[];
  acronyms: string[];
}

const highlightPluginKey = new PluginKey<DecorationSet>("analysisHighlights");

// Helper to escape regex special characters
const escapeRegExp = (s: string): string => {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Create decorations by walking through the document
const createDecorations = (
  doc: ProseMirrorNode,
  { jargonWords, longSentences, acronyms }: HighlightData,
): DecorationSet => {
  const decorations: Decoration[] = [];

  // Collect all text with positions for cross-node matching (long sentences)
  const textSegments: Array<{ text: string; from: number; to: number }> = [];
  let fullText = "";
  const positionMap: Array<{ textIndex: number; docPos: number }> = [];

  doc.descendants((node, pos) => {
    if (node.isText && node.text) {
      const startTextIndex = fullText.length;
      textSegments.push({ text: node.text, from: pos, to: pos + node.text.length });

      // Map each character position
      for (let i = 0; i < node.text.length; i++) {
        positionMap.push({ textIndex: startTextIndex + i, docPos: pos + i });
      }
      fullText += node.text;
    }
    return true;
  });

  // Helper to convert text index to document position
  const textIndexToDocPos = (textIndex: number): number => {
    const entry = positionMap[textIndex];
    return entry ? entry.docPos : -1;
  };

  // 1. Long Sentences (Blue Underline) - may span multiple nodes
  longSentences.forEach((sentence) => {
    if (!sentence) return;

    // Normalize whitespace for matching
    const normalizedSentence = sentence.trim().replace(/\s+/g, " ");
    const pattern = escapeRegExp(normalizedSentence).replace(/\\ /g, "\\s+");

    try {
      const regex = new RegExp(pattern, "gi");
      let match;
      while ((match = regex.exec(fullText)) !== null) {
        const fromTextIndex = match.index;
        const toTextIndex = match.index + match[0].length;

        const fromDocPos = textIndexToDocPos(fromTextIndex);
        const toDocPos = textIndexToDocPos(toTextIndex - 1);

        if (fromDocPos >= 0 && toDocPos >= 0) {
          decorations.push(
            Decoration.inline(fromDocPos, toDocPos + 1, {
              class: "long-sentence-underline",
            }),
          );
        }
      }
    } catch {
      console.warn("Invalid regex for long sentence:", sentence);
    }
  });

  // 2. Acronyms (Yellow Highlight) - single words with word boundaries
  acronyms.forEach((acronym) => {
    if (!acronym) return;

    const pattern = `\\b${escapeRegExp(acronym)}\\b`;

    try {
      const regex = new RegExp(pattern, "g"); // Case sensitive for acronyms
      let match;
      while ((match = regex.exec(fullText)) !== null) {
        const fromTextIndex = match.index;
        const toTextIndex = match.index + match[0].length;

        const fromDocPos = textIndexToDocPos(fromTextIndex);
        const toDocPos = textIndexToDocPos(toTextIndex - 1);

        if (fromDocPos >= 0 && toDocPos >= 0) {
          decorations.push(
            Decoration.inline(fromDocPos, toDocPos + 1, {
              class: "acronym-highlight",
            }),
          );
        }
      }
    } catch {
      console.warn("Invalid regex for acronym:", acronym);
    }
  });

  // 3. Jargon Words (Red Highlight) - case insensitive word matching
  jargonWords.forEach((word) => {
    if (!word) return;

    const pattern = `\\b${escapeRegExp(word)}\\b`;

    try {
      const regex = new RegExp(pattern, "gi");
      let match;
      while ((match = regex.exec(fullText)) !== null) {
        const fromTextIndex = match.index;
        const toTextIndex = match.index + match[0].length;

        const fromDocPos = textIndexToDocPos(fromTextIndex);
        const toDocPos = textIndexToDocPos(toTextIndex - 1);

        if (fromDocPos >= 0 && toDocPos >= 0) {
          decorations.push(
            Decoration.inline(fromDocPos, toDocPos + 1, {
              class: "jargon-highlight",
            }),
          );
        }
      }
    } catch {
      console.warn("Invalid regex for jargon:", word);
    }
  });

  return DecorationSet.create(doc, decorations);
};

// Custom extension that adds the highlight decoration plugin
const AnalysisHighlights = Extension.create({
  name: "analysisHighlights",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: highlightPluginKey,
        state: {
          init() {
            return DecorationSet.empty;
          },
          apply(tr, oldState) {
            const meta = tr.getMeta(highlightPluginKey);
            if (meta) {
              // Rebuild decorations from new highlight data
              return createDecorations(tr.doc, meta);
            }
            // Map existing decorations to new positions if document changed
            if (tr.docChanged) {
              return oldState.map(tr.mapping, tr.doc);
            }
            return oldState;
          },
        },
        props: {
          decorations(state) {
            return highlightPluginKey.getState(state);
          },
        },
      }),
    ];
  },
});

interface AnalysisTextViewerProps {
  content: string;
  jargonWords: string[];
  longSentences: string[];
  acronyms: string[];
}

export const AnalysisTextViewer = ({
  content,
  jargonWords,
  longSentences,
  acronyms,
}: AnalysisTextViewerProps) => {
  const initialContentSet = useRef(false);

  const editor = useBaseEditor({
    content,
    editable: false,
    extensions: [AnalysisHighlights],
  });

  // Reset highlight flag when content changes
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      initialContentSet.current = false;
    }
  }, [content, editor]);

  // Update decorations when highlight data changes
  useEffect(() => {
    if (!editor) return;

    // Dispatch transaction with highlight metadata to trigger decoration rebuild
    const { tr } = editor.state;
    tr.setMeta(highlightPluginKey, { jargonWords, longSentences, acronyms });
    editor.view.dispatch(tr);
    initialContentSet.current = true;
  }, [jargonWords, longSentences, acronyms, editor, content]);

  return (
    <div className="border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full">
      {/* Legend */}
      <div className="bg-[#f8f9fa] border-b border-[#ddd] p-3 flex items-center gap-4 text-xs shrink-0">
        <div className="flex items-center gap-1">
          <span className="jargon-highlight">Complex words</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="acronym-highlight">Acronym</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="long-sentence-underline">Long sentence</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-[#fcfcfc] min-h-0">
        <EditorContent editor={editor} className="min-h-full" />
      </div>
    </div>
  );
};
