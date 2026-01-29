import { useRef, useEffect } from "react";
import { Bold, Italic, List, ListOrdered, Copy, Check } from "lucide-react";
import type { SentenceChange } from "../App";

interface RichTextEditorWithHighlightsProps {
  content: string;
  sentenceChanges: SentenceChange[];
  onContentChange: (newContent: string) => void;
  onCopy?: () => void;
  copied?: boolean;
}

export function RichTextEditorWithHighlights({
  content,
  sentenceChanges: _sentenceChanges,
  onContentChange,
  onCopy,
  copied = false,
}: RichTextEditorWithHighlightsProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  // Initialize content
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== content) {
      editorRef.current.innerHTML = content;
    }
  }, [content]);

  const handleInput = () => {
    if (editorRef.current) {
      // Get the full HTML content for onChange
      const htmlContent = editorRef.current.innerHTML;
      onContentChange(htmlContent);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Handle Ctrl+A / Cmd+A to select all
    if ((e.ctrlKey || e.metaKey) && e.key === "a") {
      e.preventDefault();
      const selection = window.getSelection();
      const range = document.createRange();
      if (editorRef.current) {
        range.selectNodeContents(editorRef.current);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    setTimeout(() => handleInput(), 10);
  };

  const formatBlock = (tag: string) => {
    document.execCommand("formatBlock", false, tag);
    editorRef.current?.focus();
    setTimeout(() => handleInput(), 10);
  };

  const insertList = (ordered: boolean) => {
    const command = ordered ? "insertOrderedList" : "insertUnorderedList";
    document.execCommand(command, false);
    editorRef.current?.focus();
    setTimeout(() => handleInput(), 10);
  };

  return (
    <div className="border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full">
      {/* Toolbar */}
      <div className="sticky top-0 z-10 flex items-center gap-2 p-2 bg-[#2a2e2a] border-b border-[#dfdfdf]">
        {/* Text style dropdown */}
        <select
          onChange={(e) => formatBlock(e.target.value)}
          className="px-2 py-1 bg-transparent text-[#f4f4f4] text-sm rounded hover:bg-[#3a3e3a] border-none focus:outline-none cursor-pointer"
          defaultValue="p"
        >
          <option value="p">Normal text</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
        </select>

        <div className="w-px h-6 bg-[#ededed]" />

        <button
          type="button"
          onClick={() => execCommand("bold")}
          className="p-1 hover:bg-[#3a3e3a] rounded transition-colors"
          title="Bold"
        >
          <Bold className="w-5 h-5 text-[#f4f4f4]" />
        </button>
        <button
          type="button"
          onClick={() => execCommand("italic")}
          className="p-1 hover:bg-[#3a3e3a] rounded transition-colors"
          title="Italic"
        >
          <Italic className="w-5 h-5 text-[#f4f4f4]" />
        </button>

        <div className="w-px h-6 bg-[#ededed]" />

        <button
          type="button"
          onClick={() => insertList(false)}
          className="p-1 hover:bg-[#3a3e3a] rounded transition-colors"
          title="Bullet List"
        >
          <List className="w-5 h-5 text-[#f4f4f4]" />
        </button>
        <button
          type="button"
          onClick={() => insertList(true)}
          className="p-1 hover:bg-[#3a3e3a] rounded transition-colors"
          title="Numbered List"
        >
          <ListOrdered className="w-5 h-5 text-[#f4f4f4]" />
        </button>

        <div className="w-px h-6 bg-[#ededed]" />

        {onCopy && (
          <button
            type="button"
            onClick={onCopy}
            className="flex items-center gap-1 px-2 py-1 hover:bg-[#3a3e3a] rounded transition-colors relative"
            title="Copy"
          >
            {copied ? (
              <>
                <Check className="w-5 h-5 text-[#f4f4f4]" />
                <span className="text-[#f4f4f4] text-sm">Copied</span>
                {/* Tooltip */}
                <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-[#2a2e2a] text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                  Copied!
                </div>
              </>
            ) : (
              <>
                <Copy className="w-5 h-5 text-[#f4f4f4]" />
                <span className="text-[#f4f4f4] text-sm">Copy</span>
              </>
            )}
          </button>
        )}
      </div>

      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        className="p-6 focus:outline-none overflow-y-auto prose prose-slate max-w-none bg-[#fcfcfc] flex-1"
        style={{ fontFamily: "Inter, sans-serif" }}
        suppressContentEditableWarning
      />

      <style>{`
        [contenteditable] h1 {
          font-size: 1.875rem;
          font-weight: 700;
          margin-top: 1.5rem;
          margin-bottom: 1rem;
          line-height: 1.2;
        }
        
        [contenteditable] h1:first-child {
          margin-top: 0;
        }
        
        [contenteditable] h2 {
          font-size: 1.5rem;
          font-weight: 600;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
          line-height: 1.3;
        }
        
        [contenteditable] h2:first-child {
          margin-top: 0;
        }
        
        [contenteditable] h3 {
          font-size: 1.25rem;
          font-weight: 600;
          margin-top: 1.25rem;
          margin-bottom: 0.5rem;
          line-height: 1.4;
        }
        
        [contenteditable] h3:first-child {
          margin-top: 0;
        }
        
        [contenteditable] p {
          margin-bottom: 1rem;
          line-height: 1.7;
        }
        
        [contenteditable] ul,
        [contenteditable] ol {
          margin-bottom: 1rem;
          padding-left: 1.5rem;
        }
        
        [contenteditable] ul {
          list-style-type: disc;
        }
        
        [contenteditable] ol {
          list-style-type: decimal;
        }
        
        [contenteditable] li {
          margin-bottom: 0.5rem;
          line-height: 1.6;
          display: list-item;
        }
        
        [contenteditable] strong {
          font-weight: 600;
        }
        
        [contenteditable] em {
          font-style: italic;
        }
      `}</style>
    </div>
  );
}
