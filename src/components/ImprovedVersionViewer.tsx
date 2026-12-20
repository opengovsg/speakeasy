import { EditorContent } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { useReplacementTooltip } from "../hooks/useReplacementTooltip";
import type { Replacement } from "../lib/types";
import { ImprovedVersionToolbar } from "./ImprovedVersionToolbar";
import { ReplacementHighlights, replacementHighlightPluginKey } from "./replacementHighlights";
import { ReplacementTooltip } from "./ReplacementTooltip";

interface ImprovedVersionViewerProps {
  content: string;
  originalContent: string;
  replacements: Replacement[];
  onContentChange: (newContent: string) => void;
  onCopy?: () => void;
  copied?: boolean;
  showToolbar?: boolean;
}

export const ImprovedVersionViewer = ({
  content,
  originalContent,
  replacements,
  onContentChange,
  onCopy,
  copied,
  showToolbar = true,
}: ImprovedVersionViewerProps) => {
  const [toolbarCollapsed, setToolbarCollapsed] = useState(true);

  const toggleToolbar = () => {
    setToolbarCollapsed((collapsed) => !collapsed);
  };

  const editorContainerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const { tooltipContent, tooltipPosition } = useReplacementTooltip(editorContainerRef);

  const updateVisibility = useCallback(() => {
    const el = editorContainerRef.current;

    if (el === null) {
      return;
    }

    const rects = el.getClientRects();

    if (rects.length === 0) {
      setIsVisible(false);

      return;
    }

    const computed = window.getComputedStyle(el);
    setIsVisible(computed.display !== "none" && computed.visibility !== "hidden");
  }, []);

  useEffect(() => {
    updateVisibility();
    window.addEventListener("resize", updateVisibility, { passive: true });

    return () => {
      window.removeEventListener("resize", updateVisibility);
    };
  }, [updateVisibility]);

  const editor = useBaseEditor({
    content,
    editable: true,
    extensions: [ReplacementHighlights],
    onUpdate: (ed) => {
      onContentChange(ed.getHTML());
    },
    syncContent: isVisible,
  });

  useEffect(() => {
    if (!isVisible) {
      return;
    }

    if (editor.isDestroyed) {
      return;
    }

    const { tr } = editor.state;
    tr.setMeta(replacementHighlightPluginKey, { originalContent, replacements });
    editor.view.dispatch(tr);
  }, [replacements, originalContent, editor, isVisible]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-border-ui bg-white">
      <div className="flex shrink-0 items-center gap-4 border-b border-border-ui bg-surface-panel p-3 text-xs">
        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1">
            <mark className="replacement-highlight replacement-legend-highlight">Improvements</mark>
          </div>
        </div>
      </div>

      {showToolbar ? (
        <ImprovedVersionToolbar
          editor={editor}
          toolbarCollapsed={toolbarCollapsed}
          onToggleToolbar={toggleToolbar}
          onCopy={onCopy}
          copied={copied}
        />
      ) : null}

      <div ref={editorContainerRef} className="min-h-0 flex-1 overflow-y-auto bg-white">
        <EditorContent editor={editor} className="min-h-full" />
      </div>

      {tooltipContent !== null && tooltipContent.length > 0 ? (
        <ReplacementTooltip content={tooltipContent} x={tooltipPosition.x} y={tooltipPosition.y} />
      ) : null}
    </div>
  );
};
