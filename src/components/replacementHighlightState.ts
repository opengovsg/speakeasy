import { PluginKey } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";
import { DecorationSet } from "@tiptap/pm/view";
import { Result, Schema } from "effect";

import { replacementSchema } from "../lib/schema";
import type { Replacement } from "../lib/types";
import { createReplacementDecorations } from "./createReplacementDecorations";
import type { ReplacementHighlightData } from "./createReplacementDecorations";

export interface ReplacementHighlightState {
  decorations: DecorationSet;
  replacements: Replacement[];
  originalContent: string;
}

export const replacementHighlightPluginKey = new PluginKey<ReplacementHighlightState>(
  "replacementHighlights"
);

const replacementHighlightDataSchema = Schema.Struct({
  originalContent: Schema.String,
  replacements: Schema.Array(replacementSchema),
});

export const applyReplacementHighlightState = (
  tr: Transaction,
  oldState: ReplacementHighlightState
): ReplacementHighlightState => {
  const parsedReplacement = Schema.decodeUnknownResult(replacementHighlightDataSchema)(
    tr.getMeta(replacementHighlightPluginKey)
  );

  if (Result.isSuccess(parsedReplacement)) {
    const meta: ReplacementHighlightData = parsedReplacement.success;

    return {
      decorations: createReplacementDecorations(tr.doc, meta),
      originalContent: meta.originalContent,
      replacements: meta.replacements.map((item) => ({
        original: item.original,
        replacement: item.replacement,
        type: item.type,
      })),
    };
  }

  if (tr.docChanged) {
    return {
      ...oldState,
      decorations: createReplacementDecorations(tr.doc, {
        originalContent: oldState.originalContent,
        replacements: oldState.replacements,
      }),
    };
  }

  return oldState;
};

export const initReplacementHighlightState = (): ReplacementHighlightState => {
  const emptyReplacements: Replacement[] = [];

  return {
    decorations: DecorationSet.empty,
    originalContent: "",
    replacements: emptyReplacements,
  };
};
