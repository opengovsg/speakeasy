import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent } from "@tiptap/react";
import { Bold, Italic, ChevronDown, ChevronUp, List, ListOrdered } from "lucide-react";
import sanitizeHtml from "sanitize-html";
import { useBoolean } from "usehooks-ts";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";

const BLOCK_TAGS = ["p", "h1", "h2", "h3"] as const;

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

  const { value: toolbarCollapsed, toggle: toggleToolbar } = useBoolean(true);

  return (
    <div
      className={`flex h-full flex-col overflow-hidden rounded-lg border border-[#ddd] bg-white ${className}`}
    >
      {showToolbar ? (
        <div className="sticky top-0 z-10 flex shrink-0 flex-col border-b border-[#dfdfdf] bg-[#2a2e2a]">
          {/* Mobile only: collapsible toggle */}
          <button
            type="button"
            onClick={toggleToolbar}
            className="flex min-h-9 w-full cursor-pointer items-center justify-between gap-2 px-2 py-2 text-left text-sm leading-5 text-[#f4f4f4] transition-colors hover:bg-[#3a3e3a] lg:hidden"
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
            {/* Text style dropdown */}
            <select
              onChange={(e) => {
                const val = e.target.value as (typeof BLOCK_TAGS)[number];
                if (val === "p") {
                  editor?.chain().focus().setParagraph().run();
                } else if (val === "h1") {
                  editor?.chain().focus().toggleHeading({ level: 1 }).run();
                } else if (val === "h2") {
                  editor?.chain().focus().toggleHeading({ level: 2 }).run();
                } else if (val === "h3") {
                  editor?.chain().focus().toggleHeading({ level: 3 }).run();
                }
              }}
              className="cursor-pointer rounded border-none bg-transparent px-2 py-1 text-sm text-[#f4f4f4] hover:bg-[#3a3e3a] focus:outline-none"
              value={
                editor?.isActive("heading", { level: 1 })
                  ? "h1"
                  : editor?.isActive("heading", { level: 2 })
                    ? "h2"
                    : editor?.isActive("heading", { level: 3 })
                      ? "h3"
                      : "p"
              }
            >
              {BLOCK_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag === "p" ? "Normal text" : `Heading ${tag.slice(1)}`}
                </option>
              ))}
            </select>

            <div className="h-6 w-px bg-[#ededed]" />

            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleBold().run()}
              className={`cursor-pointer rounded p-1 transition-colors hover:bg-[#3a3e3a] ${
                editor?.isActive("bold") ? "bg-[#3a3e3a]" : ""
              }`}
              title="Bold"
            >
              <Bold className="h-5 w-5 text-[#f4f4f4]" />
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              className={`cursor-pointer rounded p-1 transition-colors hover:bg-[#3a3e3a] ${
                editor?.isActive("italic") ? "bg-[#3a3e3a]" : ""
              }`}
              title="Italic"
            >
              <Italic className="h-5 w-5 text-[#f4f4f4]" />
            </button>

            <div className="h-6 w-px bg-[#ededed]" />

            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
              className={`cursor-pointer rounded p-1 transition-colors hover:bg-[#3a3e3a] ${
                editor?.isActive("bulletList") ? "bg-[#3a3e3a]" : ""
              }`}
              title="Bullet List"
            >
              <List className="h-5 w-5 text-[#f4f4f4]" />
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              className={`cursor-pointer rounded p-1 transition-colors hover:bg-[#3a3e3a] ${
                editor?.isActive("orderedList") ? "bg-[#3a3e3a]" : ""
              }`}
              title="Numbered List"
            >
              <ListOrdered className="h-5 w-5 text-[#f4f4f4]" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1 overflow-y-auto bg-[#fcfcfc]">
        <EditorContent editor={editor} className="min-h-full" />

        {/* Custom placeholder overlay */}
        {isEmpty ? (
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
