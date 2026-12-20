import { Check, Copy, FilePen } from "lucide-react";
import type { RefObject } from "react";

interface StartNewModalBodyProps {
  onClose: () => void;
  onConfirm: () => void;
  onCopyImproved: () => void;
  copiedImproved: boolean;
  cancelRef: RefObject<HTMLButtonElement | null>;
}

export const StartNewModalBody = ({
  onClose,
  onConfirm,
  onCopyImproved,
  copiedImproved,
  cancelRef,
}: StartNewModalBodyProps) => (
  <dialog
    open
    className="contents"
    aria-labelledby="start-new-modal-title"
    aria-describedby="start-new-modal-desc"
  >
    <div className="mb-5 flex gap-2.5 sm:mb-6 sm:gap-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-highlight sm:size-9">
        <FilePen className="size-4 text-brand sm:size-[18px]" aria-hidden />
      </div>
      <div className="min-w-0">
        <h2
          id="start-new-modal-title"
          className="text-[17px] font-semibold text-ink-strong sm:text-[18px]"
        >
          Start a new analysis?
        </h2>
        <p
          id="start-new-modal-desc"
          className="mt-1 text-[13px] leading-snug text-ink-secondary sm:text-[14px]"
        >
          Your current analysis and improved text will be cleared. Copy your improved text first if
          you’d like to keep it.
        </p>
      </div>
    </div>
    <div className="flex flex-col gap-5 sm:gap-4">
      <button
        type="button"
        onClick={onCopyImproved}
        className="flex min-h-[48px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg p-3 font-inter text-[13px] font-medium text-brand transition-colors hover:bg-surface-app hover:text-brand-hover sm:min-h-0 sm:w-auto sm:self-start sm:py-2.5 sm:text-[14px]"
      >
        {copiedImproved ? (
          <>
            <Check className="size-4 shrink-0" />
            Copied!
          </>
        ) : (
          <>
            <Copy className="size-4 shrink-0" />
            Copy improved text first
          </>
        )}
      </button>
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:justify-between sm:gap-3">
        <button
          type="button"
          ref={cancelRef}
          onClick={onClose}
          className="min-h-[52px] cursor-pointer touch-manipulation rounded-lg bg-surface-app px-4 py-3 font-inter text-[14px] font-medium text-brand transition-colors hover:bg-surface-soft sm:min-h-[44px] sm:py-2.5"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="min-h-[52px] cursor-pointer touch-manipulation rounded-lg bg-brand px-4 py-3 font-inter text-[14px] font-medium text-white transition-colors hover:bg-brand-hover sm:min-h-[44px] sm:py-2.5"
        >
          Start new
        </button>
      </div>
    </div>
  </dialog>
);
