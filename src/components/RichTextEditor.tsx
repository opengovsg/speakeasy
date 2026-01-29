import { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Italic, List, ListOrdered } from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  minHeight?: string;
  placeholder?: string;
  showToolbar?: boolean;
}

export function RichTextEditor({
  value,
  onChange,
  className = "",
  minHeight: _minHeight = "384px",
  placeholder: _placeholder = "Start typing...",
  showToolbar = true,
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Placeholder.configure({
        placeholder: () => "",
        showOnlyWhenEditable: true,
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: "p-6 focus:outline-none prose prose-slate max-w-none min-h-full",
        style: "font-family: Inter, sans-serif",
      },
    },
  });

  // Sync external value changes
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [value, editor]);

  const isEmpty = editor?.isEmpty ?? true;

  return (
    <div
      className={`border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full ${className}`}
    >
      {showToolbar && (
        <div className="sticky top-0 z-10 flex items-center gap-2 p-2 bg-[#2a2e2a] border-b border-[#dfdfdf] flex-shrink-0">
          {/* Text style dropdown */}
          <select
            onChange={(e) => {
              const val = e.target.value;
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
            className="px-2 py-1 bg-transparent text-[#f4f4f4] text-sm rounded hover:bg-[#3a3e3a] border-none focus:outline-none cursor-pointer"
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
            <option value="p">Normal text</option>
            <option value="h1">Heading 1</option>
            <option value="h2">Heading 2</option>
            <option value="h3">Heading 3</option>
          </select>

          <div className="w-px h-6 bg-[#ededed]" />

          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBold().run()}
            className={`p-1 hover:bg-[#3a3e3a] rounded transition-colors ${
              editor?.isActive("bold") ? "bg-[#3a3e3a]" : ""
            }`}
            title="Bold"
          >
            <Bold className="w-5 h-5 text-[#f4f4f4]" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            className={`p-1 hover:bg-[#3a3e3a] rounded transition-colors ${
              editor?.isActive("italic") ? "bg-[#3a3e3a]" : ""
            }`}
            title="Italic"
          >
            <Italic className="w-5 h-5 text-[#f4f4f4]" />
          </button>

          <div className="w-px h-6 bg-[#ededed]" />

          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            className={`p-1 hover:bg-[#3a3e3a] rounded transition-colors ${
              editor?.isActive("bulletList") ? "bg-[#3a3e3a]" : ""
            }`}
            title="Bullet List"
          >
            <List className="w-5 h-5 text-[#f4f4f4]" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            className={`p-1 hover:bg-[#3a3e3a] rounded transition-colors ${
              editor?.isActive("orderedList") ? "bg-[#3a3e3a]" : ""
            }`}
            title="Numbered List"
          >
            <ListOrdered className="w-5 h-5 text-[#f4f4f4]" />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-[#fcfcfc] relative min-h-0">
        <EditorContent editor={editor} className="min-h-full" />

        {/* Custom placeholder overlay */}
        {isEmpty && (
          <div
            className="absolute top-0 left-0 p-6 pointer-events-none text-[#94a3b8]"
            style={{
              fontFamily: "Inter, sans-serif",
              maxWidth: "calc(100% - 48px)",
            }}
          >
            <div className="text-[1.875rem] font-bold leading-[1.2] mb-4">
              Paste in your content and we'll tell you how easy it is to read.
            </div>
            <div className="text-base">Paste from clipboard, or just start typing.</div>
          </div>
        )}
      </div>
    </div>
  );
}
