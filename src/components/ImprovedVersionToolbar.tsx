import type { Editor } from "@tiptap/react";
import { Check, ChevronDown, ChevronUp, Copy } from "lucide-react";

import { cn } from "../lib/cn";
import { EditorToolbar } from "./EditorToolbar";

interface ImprovedVersionToolbarProps {
  editor: Editor | null;
  toolbarCollapsed: boolean;
  onToggleToolbar: () => void;
  onCopy?: () => void;
  copied?: boolean;
}

export const ImprovedVersionToolbar = ({
  editor,
  toolbarCollapsed,
  onToggleToolbar,
  onCopy,
  copied,
}: ImprovedVersionToolbarProps) => (
  <div className="sticky top-0 z-10 flex shrink-0 flex-col border-b border-border-ui bg-white">
    <button
      type="button"
      onClick={onToggleToolbar}
      className="flex min-h-9 w-full cursor-pointer touch-manipulation items-center justify-between gap-2 p-2 text-left text-sm leading-5 text-ink-body-soft transition-colors hover:bg-surface-panel active:bg-surface-hover lg:hidden"
      aria-expanded={!toolbarCollapsed}
      aria-label={toolbarCollapsed ? "Expand formatting toolbar" : "Collapse formatting toolbar"}
    >
      <span className="pl-1 leading-5">Format</span>
      {toolbarCollapsed ? (
        <ChevronDown className="size-5 shrink-0 text-ink-secondary" />
      ) : (
        <ChevronUp className="size-5 shrink-0 text-ink-secondary" />
      )}
    </button>
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 p-2 pt-0 lg:pt-2",
        toolbarCollapsed && "hidden lg:flex"
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <EditorToolbar
          editor={editor}
          showBlockFormat={false}
          classes={{
            button: "hover:bg-surface-hover",
            buttonActive: "bg-border-subtle",
            divider: "h-6 w-px bg-border-ui",
            select: "text-ink-body-soft hover:bg-surface-hover focus:ring-1 focus:ring-brand",
          }}
        />
      </div>
      {onCopy === undefined ? null : (
        <button
          type="button"
          onClick={onCopy}
          className="flex min-h-[32px] shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-md border border-brand bg-white px-3 py-1 text-[12px] font-medium text-brand transition-colors hover:bg-brand-subtle"
        >
          {copied === true ? (
            <>
              <Check className="size-3.5 shrink-0" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="size-3.5 shrink-0" />
              Copy
            </>
          )}
        </button>
      )}
    </div>
  </div>
);
