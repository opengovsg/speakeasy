import type { Editor } from "@tiptap/react";
import type { LucideIcon } from "lucide-react";

import { cn } from "../lib/cn";

interface EditorToolbarButtonProps {
  editor: Editor | null;
  mark: string;
  title: string;
  icon: LucideIcon;
  buttonClassName: string;
  buttonActiveClassName: string;
  onClick: () => void;
}

export const EditorToolbarButton = ({
  editor,
  mark,
  title,
  icon: Icon,
  buttonClassName,
  buttonActiveClassName,
  onClick,
}: EditorToolbarButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(buttonClassName, editor?.isActive(mark) === true && buttonActiveClassName)}
    title={title}
  >
    <Icon className="size-4" />
  </button>
);
