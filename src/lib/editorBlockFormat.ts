import "@tiptap/extension-heading";
import "@tiptap/extension-paragraph";
import type { Editor } from "@tiptap/react";

export const BLOCK_TAGS = ["p", "h1", "h2", "h3"] as const;

type BlockTag = (typeof BLOCK_TAGS)[number];

/** Current block format at selection (paragraph or heading level). */
function headingLevelFromTag(tag: Exclude<BlockTag, "p">): 1 | 2 | 3 {
  if (tag === "h1") {
    return 1;
  }

  if (tag === "h2") {
    return 2;
  }

  return 3;
}

export function getBlockFormatFromEditor(editor: Editor | null): BlockTag {
  if (editor === null) {
    return "p";
  }

  if (editor.isActive("heading", { level: 1 })) {
    return "h1";
  }

  if (editor.isActive("heading", { level: 2 })) {
    return "h2";
  }

  if (editor.isActive("heading", { level: 3 })) {
    return "h3";
  }

  return "p";
}

/** Apply block format (paragraph or heading) to the current selection. */
export function applyBlockFormat(editor: Editor | null, tag: BlockTag): void {
  if (editor === null) {
    return;
  }

  if (tag === "p") {
    // SAFETY: StarterKit registers setParagraph on the editor command chain at runtime.
    editor.chain().focus().setParagraph().run();

    return;
  }

  // SAFETY: StarterKit registers toggleHeading on the editor command chain at runtime.
  editor
    .chain()
    .focus()
    .toggleHeading({ level: headingLevelFromTag(tag) })
    .run();
}

export function getBlockOptionLabel(tag: BlockTag): string {
  return tag === "p" ? "Normal text" : `Heading ${tag.slice(1)}`;
}
