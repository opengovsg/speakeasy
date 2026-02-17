/**
 * Entry Disclaimer Modal — shown once per session on entry.
 * Blocks all background interaction; can only be dismissed via "I understand".
 * No close on backdrop click or ESC.
 */
import { AnimatePresence, motion } from "framer-motion";
import { useCallback } from "react";
import { useEventListener } from "usehooks-ts";

import ogpLogo from "@/assets/ogp-logo.png";

const MODAL_TRANSITION = {
  type: "tween" as const,
  duration: 0.18,
  ease: [0.25, 0.1, 0.25, 1] as const,
};

const HFPG_URL = "https://www.hack.gov.sg/about-hfpg/";

export interface EntryDisclaimerModalProps {
  isOpen: boolean;
  onAcknowledge: () => void;
}

export const EntryDisclaimerModal = ({ isOpen, onAcknowledge }: EntryDisclaimerModalProps) => {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    [isOpen],
  );

  useEventListener("keydown", handleKeyDown, undefined, { capture: true });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="entry-disclaimer"
          className="fixed inset-0 bg-black/50 flex items-end lg:items-center justify-center p-0 lg:p-4 z-100"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_TRANSITION}
          onClick={(e) => e.stopPropagation()}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="entry-disclaimer-title"
          aria-describedby="entry-disclaimer-desc"
        >
          <motion.div
            className="bg-white rounded-t-xl lg:rounded-lg w-full max-w-full lg:max-w-lg shadow-[0px_0px_8px_2px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={MODAL_TRANSITION}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-6 flex flex-col gap-4 sm:gap-6">
              <img src={ogpLogo} alt="OGP" className="h-10 w-auto object-contain self-start" />
              <p
                id="entry-disclaimer-desc"
                className="text-[#333333] text-[14px] sm:text-[15px] leading-normal font-dm-sans"
              >
                This is an experimental prototype built during OGP's{" "}
                <a
                  href={HFPG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:no-underline font-medium text-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb] focus:ring-offset-2 rounded"
                >
                  Hack for Public Good
                </a>
                . It is available for testing and feedback purposes only. It may change or be
                discontinued without notice as we learn what works best.
              </p>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onAcknowledge}
                  className="min-h-[44px] px-5 sm:px-6 py-2.5 bg-[#030213] text-white text-[14px] sm:text-[15px] font-semibold rounded-lg hover:bg-[#0f0e1a] focus:outline-none focus:ring-2 focus:ring-[#030213] focus:ring-offset-2 touch-manipulation font-dm-sans cursor-pointer"
                >
                  I understand
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
