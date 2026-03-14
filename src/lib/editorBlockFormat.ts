import type { Editor } from "@tiptap/react";

export const BLOCK_TAGS = ["p", "h1", "h2", "h3"] as const;
export type BlockTag = (typeof BLOCK_TAGS)[number];

/** Current block format at selection (paragraph or heading level). */
export function getBlockFormatFromEditor(editor: Editor | null): BlockTag {
  if (!editor) return "p";
  if (editor.isActive("heading", { level: 1 })) return "h1";
  if (editor.isActive("heading", { level: 2 })) return "h2";
  if (editor.isActive("heading", { level: 3 })) return "h3";
  return "p";
}

/** Chain with Paragraph + Heading commands (StarterKit); base ChainedCommands doesn't declare these. */
type ParagraphHeadingChain = {
  setParagraph(): ParagraphHeadingChain;
  toggleHeading(attrs: { level: number }): ParagraphHeadingChain;
  run(): boolean;
};

/** Apply block format (paragraph or heading) to the current selection. */
export function applyBlockFormat(editor: Editor | null, tag: BlockTag): void {
  if (!editor) return;
  const chain = editor.chain().focus() as unknown as ParagraphHeadingChain;
  if (tag === "p") {
    chain.setParagraph().run();
  } else {
    const level = Number(tag.slice(1)) as 1 | 2 | 3;
    chain.toggleHeading({ level }).run();
  }
}

export function getBlockOptionLabel(tag: BlockTag): string {
  return tag === "p" ? "Normal text" : `Heading ${tag.slice(1)}`;
}
