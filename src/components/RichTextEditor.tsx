import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent } from "@tiptap/react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import sanitizeHtml from "sanitize-html";
import { useBoolean } from "usehooks-ts";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";
import { EditorToolbar } from "./EditorToolbar";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  minHeight?: string;
  placeholder?: string;
  showToolbar?: boolean;
}

export const RichTextEditor = ({
  value,
  onChange,
  className = "",
  minHeight: _minHeight = "384px",
  placeholder: _placeholder = "Start typing...",
  showToolbar = true,
}: RichTextEditorProps) => {
  const editor = useBaseEditor({
    content: value,
    extensions: [
      Placeholder.configure({
        placeholder: () => "",
        showOnlyWhenEditable: true,
      }),
    ],
    onUpdate: (editor) => {
      onChange(editor.getHTML());
    },
  });

  // Check both editor state and value prop to handle external content updates (matches appStore)
  const hasTextContent =
    sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).trim().length > 0;
  // Check for structural content like lists (even if they have no text yet)
  const hasStructuralContent = /<(ul|ol|li|h[1-6])\b/.test(value);
  const isEmpty = !hasTextContent && !hasStructuralContent && (editor?.isEmpty ?? true);

  const [isFocused, setIsFocused] = useState(false);
  useEffect(() => {
    if (!editor) return;
    const onFocus = () => setIsFocused(true);
    const onBlur = () => setIsFocused(false);
    editor.on("focus", onFocus);
    editor.on("blur", onBlur);
    return () => {
      editor.off("focus", onFocus);
      editor.off("blur", onBlur);
    };
  }, [editor]);

  const { value: toolbarCollapsed, toggle: toggleToolbar } = useBoolean(true);

  return (
    <div
      className={`flex h-full flex-col overflow-hidden rounded-lg border border-[#ddd] bg-white ${className}`}
    >
      {showToolbar ? (
        <div className="sticky top-0 z-10 flex shrink-0 flex-col border-b border-[#dfdfdf] bg-white">
          {/* Mobile only: collapsible toggle */}
          <button
            type="button"
            onClick={toggleToolbar}
            className="flex min-h-9 w-full cursor-pointer items-center justify-between gap-2 px-2 py-2 text-left text-sm leading-5 text-[#111827] transition-colors hover:bg-[#f3f4f6] lg:hidden"
            aria-expanded={!toolbarCollapsed}
            aria-label={
              toolbarCollapsed ? "Expand formatting toolbar" : "Collapse formatting toolbar"
            }
          >
            <span className="pl-3 leading-5">Format</span>
            {toolbarCollapsed ? (
              <ChevronDown className="h-5 w-5 shrink-0" />
            ) : (
              <ChevronUp className="h-5 w-5 shrink-0" />
            )}
          </button>
          {/* Toolbar controls: on mobile/tablet collapse when toolbarCollapsed; on desktop (lg+) always visible */}
          <div
            className={cn(
              "flex flex-wrap items-center gap-2 p-2 pt-0 lg:pt-2",
              toolbarCollapsed && "hidden lg:flex",
            )}
          >
            <EditorToolbar
              editor={editor}
              classes={{
                select: "text-[#111827] hover:bg-[#f3f4f6]",
                divider: "h-6 w-px bg-[#e5e7eb]",
                button:
                  "hover:bg-[#f3f4f6] [&_svg]:h-5 [&_svg]:w-5 [&_svg]:text-[#111827]",
                buttonActive: "bg-[#e5e7eb]",
              }}
            />
          </div>
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1 overflow-y-auto bg-[#fcfcfc]">
        <EditorContent editor={editor} className="min-h-full" />

        {/* Custom placeholder overlay: hide when editor is focused */}
        {isEmpty && !isFocused ? (
          <div className="pointer-events-none absolute top-0 left-0 max-w-[calc(100%-32px)] p-4 font-inter leading-[1.5] text-[#94a3b8] sm:max-w-[calc(100%-48px)] sm:p-6">
            <div className="mb-3 text-xl leading-[1.2] font-bold sm:mb-4 sm:text-[1.875rem]">
              Paste in your content and we'll tell you how easy it is to read.
            </div>
            <div className="text-sm leading-[1.5] sm:text-base">
              Paste from clipboard, or just start typing.
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
