import { Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { EditorContent } from "@tiptap/react";
import { Result, Schema } from "effect";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";
import { escapeRegExp } from "../utils/textAnalysis";
import { EditorToolbar } from "./EditorToolbar";

// TipTap schema (StarterKit + heading levels 1–3) aligns with ALLOWED_HTML_TAGS in lib/allowedHtmlTags.ts

interface HighlightData {
  readonly longSentences: readonly string[];
  readonly acronyms: readonly string[];
}

const highlightPluginKey = new PluginKey<DecorationSet>("analysisHighlights");

const highlightDataSchema = Schema.Struct({
  acronyms: Schema.Array(Schema.String),
  longSentences: Schema.Array(Schema.String),
});

// Create decorations by walking through the document
const createDecorations = (
  doc: ProseMirrorNode,
  { longSentences, acronyms }: HighlightData
): DecorationSet => {
  const decorations: Decoration[] = [];

  // Collect all text with positions for cross-node matching (long sentences)
  const textSegments: { text: string; from: number; to: number }[] = [];
  let fullText = "";
  const positionMap: { textIndex: number; docPos: number }[] = [];

  doc.descendants((node, pos) => {
    if (node.isText && node.text !== undefined && node.text.length > 0) {
      const startTextIndex = fullText.length;
      textSegments.push({ from: pos, text: node.text, to: pos + node.text.length });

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

  // 1. Long Sentences (Blue Underline) - may span multiple nodes
  for (const sentence of longSentences) {
    if (sentence.length === 0) {
      continue;
    }

    // Normalize whitespace for matching
    const normalizedSentence = sentence.trim().replaceAll(/\s+/gu, " ");
    const pattern = escapeRegExp(normalizedSentence).replaceAll("\\ ", "\\s+");

    try {
      const regex = new RegExp(pattern, "giu");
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
            })
          );
        }
      }
    } catch {
      console.warn("Invalid regex for long sentence:", sentence);
    }
  }

  // 2. Acronyms (Yellow Highlight) - single words with word boundaries
  for (const acronym of acronyms) {
    if (acronym.length === 0) {
      continue;
    }

    const pattern = `\\b${escapeRegExp(acronym)}\\b`;

    try {
      // Case sensitive for acronyms
      const regex = new RegExp(pattern, "gu");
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
            })
          );
        }
      }
    } catch {
      console.warn("Invalid regex for acronym:", acronym);
    }
  }

  return DecorationSet.create(doc, decorations);
};

// Custom extension that adds the highlight decoration plugin
const AnalysisHighlights = Extension.create({
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: highlightPluginKey,
        props: {
          decorations(state) {
            return highlightPluginKey.getState(state);
          },
        },
        state: {
          apply(tr, oldState) {
            const parsedHighlight = Schema.decodeUnknownResult(highlightDataSchema)(
              tr.getMeta(highlightPluginKey)
            );

            if (Result.isSuccess(parsedHighlight)) {
              // Rebuild decorations from new highlight data
              return createDecorations(tr.doc, parsedHighlight.success);
            }

            // Map existing decorations to new positions if document changed
            if (tr.docChanged) {
              // oxlint-disable-next-line unicorn/no-array-method-this-argument -- ProseMirror DecorationSet#map, not Array#map
              return oldState.map(tr.mapping, tr.doc);
            }

            return oldState;
          },
          init() {
            return DecorationSet.empty;
          },
        },
      }),
    ];
  },

  name: "analysisHighlights",
});

interface AnalysisTextViewerProps {
  content: string;
  longSentences: string[];
  acronyms: string[];
}

export const AnalysisTextViewer = ({
  content,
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
    if (editor !== null && content !== editor.getHTML()) {
      initialContentSet.current = false;
    }
  }, [content, editor]);

  // Update decorations when highlight data changes
  useEffect(() => {
    if (editor === null) {
      return;
    }

    // Dispatch transaction with highlight metadata to trigger decoration rebuild
    const { tr } = editor.state;
    tr.setMeta(highlightPluginKey, { acronyms, longSentences });
    editor.view.dispatch(tr);
    initialContentSet.current = true;
  }, [longSentences, acronyms, editor]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-border-ui bg-white">
      {/* Legend */}
      <div className="flex shrink-0 items-center gap-4 border-b border-border-ui bg-surface-panel p-3 text-xs">
        <div className="flex items-center gap-1">
          <span className="acronym-highlight">Acronym</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="long-sentence-underline">Long sentence</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto bg-surface-input">
        <EditorContent editor={editor} className="min-h-full" />
      </div>
    </div>
  );
};

interface AnalysisEditorProps {
  value: string;
  editable?: boolean;
  onChange: (value: string) => void;
  longSentences: string[];
  acronyms: string[];
  floatingBottom?: ReactNode;
  showToolbar?: boolean;
}

export const AnalysisEditor = ({
  value,
  editable = true,
  onChange,
  longSentences,
  acronyms,
  floatingBottom,
  showToolbar = true,
}: AnalysisEditorProps) => {
  const editor = useBaseEditor({
    content: value,
    editable,
    extensions: [AnalysisHighlights],
    onUpdate: (ed) => {
      onChange(ed.getHTML());
    },
  });

  const hasFloatingBottom = Boolean(floatingBottom);

  useEffect(() => {
    if (editor === null) {
      return;
    }

    const { tr } = editor.state;
    tr.setMeta(highlightPluginKey, { acronyms, longSentences });
    editor.view.dispatch(tr);
  }, [longSentences, acronyms, editor]);

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-lg border border-border-ui bg-white">
      {/* Legend */}
      <div className="flex shrink-0 items-center gap-4 border-b border-border-ui bg-surface-panel p-3 text-xs">
        <div className="flex items-center gap-1">
          <span className="acronym-highlight">Acronym</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="long-sentence-underline">Long sentence</span>
        </div>
      </div>

      {showToolbar ? (
        <div className="sticky top-0 z-10 flex shrink-0 flex-col border-b border-border-ui bg-white">
          <div className="flex flex-wrap items-center gap-2 p-2 pt-2">
            <EditorToolbar
              editor={editor}
              classes={{
                button: "hover:bg-surface-hover",
                buttonActive: "bg-border-subtle",
                divider: "h-6 w-px bg-border-ui",
                select: "text-ink-body-soft hover:bg-surface-hover focus:ring-1 focus:ring-brand",
              }}
            />
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto bg-surface-input",
          hasFloatingBottom ? "pb-24" : undefined
        )}
      >
        <EditorContent editor={editor} className="min-h-full" />
      </div>

      {hasFloatingBottom ? (
        <div className="pointer-events-none absolute inset-x-4 bottom-4">
          <div className="pointer-events-auto">{floatingBottom}</div>
        </div>
      ) : null}
    </div>
  );
};
