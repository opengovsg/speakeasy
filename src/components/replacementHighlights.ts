import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { DecorationSet } from "@tiptap/pm/view";

import {
  applyReplacementHighlightState,
  initReplacementHighlightState,
  replacementHighlightPluginKey,
} from "./replacementHighlightState";

export { replacementHighlightPluginKey } from "./replacementHighlightState";

export const ReplacementHighlights = Extension.create({
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: replacementHighlightPluginKey,
        props: {
          decorations(state) {
            return (
              replacementHighlightPluginKey.getState(state)?.decorations ?? DecorationSet.empty
            );
          },
        },
        state: {
          apply: applyReplacementHighlightState,
          init: initReplacementHighlightState,
        },
      }),
    ];
  },

  name: "replacementHighlights",
});
