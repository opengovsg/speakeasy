import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { DecorationSet } from "@tiptap/pm/view";
import { Result, Schema } from "effect";

import { createDecorations } from "./createAnalysisDecorations";

// TipTap schema (StarterKit + heading levels 1–3) aligns with ALLOWED_HTML_TAGS in lib/allowedHtmlTags.ts

export const highlightPluginKey = new PluginKey<DecorationSet>("analysisHighlights");

const highlightDataSchema = Schema.Struct({
  acronyms: Schema.Array(Schema.String),
  longSentences: Schema.Array(Schema.String),
});

// Custom extension that adds the highlight decoration plugin
export const AnalysisHighlights = Extension.create({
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
