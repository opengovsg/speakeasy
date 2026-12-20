import type { RefObject } from "react";

import { usePresence } from "../hooks/usePresence";
import { cn } from "../lib/cn";
import { StartNewModalBody } from "./StartNewModalBody";

const EXIT_MS = 200;

export interface StartNewModalProps extends Record<string, unknown> {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onCopyImproved: () => void;
  copiedImproved: boolean;
  cancelRef: RefObject<HTMLButtonElement | null>;
}

export const StartNewModal = ({
  isOpen,
  onClose,
  onConfirm,
  onCopyImproved,
  copiedImproved,
  cancelRef,
}: StartNewModalProps) => {
  const { present, shown } = usePresence(isOpen, EXIT_MS);

  if (!present) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center bg-black/20 p-4 backdrop-blur-[6px] transition-opacity duration-200 sm:p-6",
        shown ? "opacity-100" : "opacity-0"
      )}
      role="presentation"
      onClick={onClose}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          onClose();
        }
      }}
    >
      <div
        className={cn(
          "mx-4 max-h-[90vh] w-full max-w-[400px] overflow-y-auto rounded-xl border border-border-slate bg-white p-5 shadow-xl transition duration-200 sm:mx-6 sm:max-w-[420px] sm:rounded-2xl sm:p-6",
          shown ? "scale-100 opacity-100" : "scale-95 opacity-0"
        )}
        role="presentation"
        onClick={(e) => {
          e.stopPropagation();
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
        }}
      >
        <StartNewModalBody
          onClose={onClose}
          onConfirm={onConfirm}
          onCopyImproved={onCopyImproved}
          copiedImproved={copiedImproved}
          cancelRef={cancelRef}
        />
      </div>
    </div>
  );
};
