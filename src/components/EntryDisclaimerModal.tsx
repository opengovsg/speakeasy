/**
 * Entry Disclaimer Modal — shown once per session on entry.
 * Blocks all background interaction; can only be dismissed via "I understand".
 * No close on backdrop click or ESC.
 */
import { AnimatePresence, motion } from "framer-motion";
import { useEventListener } from "usehooks-ts";

import ogpLogo from "@/assets/ogp-logo.png";

const MODAL_TRANSITION = {
  type: "tween" as const,
  duration: 0.18,
  ease: [0.25, 0.1, 0.25, 1] as const,
};

const HFPG_URL = "https://www.hack.gov.sg/about-hfpg/";

type EntryDisclaimerModalProps = {
  isOpen: boolean;
  onAcknowledge: () => void;
};

export const EntryDisclaimerModal = ({ isOpen, onAcknowledge }: EntryDisclaimerModalProps) => {
  const handleKeyDown = (e: KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  useEventListener("keydown", handleKeyDown, undefined, { capture: true });

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="entry-disclaimer"
          className="fixed inset-0 z-100 flex items-end justify-center bg-black/50 p-0 lg:items-center lg:p-4"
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
            className="flex w-full max-w-full flex-col overflow-hidden rounded-t-xl bg-white shadow-[0px_0px_8px_2px_rgba(0,0,0,0.15)] lg:max-w-lg lg:rounded-lg"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={MODAL_TRANSITION}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col gap-4 p-4 sm:gap-6 sm:p-6">
              <img src={ogpLogo} alt="OGP" className="h-10 w-auto self-start object-contain" />
              <p
                id="entry-disclaimer-desc"
                className="font-dm-sans text-[14px] leading-normal text-[#333333] sm:text-[15px]"
              >
                This is an experimental prototype built during OGP's{" "}
                <a
                  href={HFPG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded font-medium text-[#2563eb] underline hover:no-underline focus:ring-2 focus:ring-[#2563eb] focus:ring-offset-2 focus:outline-none"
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
                  className="min-h-[44px] cursor-pointer touch-manipulation rounded-lg bg-[#030213] px-5 py-2.5 font-dm-sans text-[14px] font-semibold text-white hover:bg-[#0f0e1a] focus:ring-2 focus:ring-[#030213] focus:ring-offset-2 focus:outline-none sm:px-6 sm:text-[15px]"
                >
                  I understand
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
