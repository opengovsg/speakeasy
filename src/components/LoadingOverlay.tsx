import { useState, useEffect } from "react";
import { TypeAnimation } from "react-type-animation";

import { cn } from "../lib/cn";

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
}

const loadingMessages = [
  "Meeting WCAG 3.1.4: A mechanism for identifying the expanded form or meaning of abbreviations is available.",
  "Meeting WCAG 3.1.3: A mechanism is available for identifying specific definitions of words or phrases used in an unusual or restricted way, including idioms and jargon.",
  "Meeting DSS BD-4: Write in a clear and concise manner that is easy to read and understand; Choose simple words that most people can understand.",
];

export const LoadingOverlay = ({ isVisible, message: _message }: LoadingOverlayProps) => {
  const [progress, setProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  // Key-based remount at call site resets state when visibility toggles; no effect-driven reset
  useEffect(() => {
    if (!isVisible) return;

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return prev + 1;
      });
    }, 100);

    const messageInterval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        setMessageIndex((prev) => (prev + 1) % loadingMessages.length);
        setIsAnimating(false);
      }, 300);
    }, 4000);

    return () => {
      clearInterval(progressInterval);
      clearInterval(messageInterval);
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(242,244,241,0.6)] pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] backdrop-blur-xs">
      <div className="flex w-full max-w-[450px] min-w-0 flex-col items-center gap-4 sm:gap-[27px]">
        {/* Typewriter — single line, no overflow (react-type-animation, MIT) */}
        <div className="flex min-h-12 w-full min-w-0 shrink-0 items-center justify-center overflow-hidden font-dm-sans text-lg font-medium text-[#2c492e] sm:text-xl">
          <TypeAnimation
            sequence={[
              // Same prefix "Making your text " only types once, then we swap the ending
              "Making your text clearer...",
              600,
              "Making your text simpler...",
              600,
              "Making your text easier to read.",
              600,
              "Making your text crystal clear.",
              700,
              "One sec...",
              400,
            ]}
            wrapper="span"
            speed={48}
            deletionSpeed={32}
            repeat={Infinity}
            cursor
            className="block max-w-full overflow-hidden text-center whitespace-nowrap"
            style={{ minHeight: "1.5em", display: "inline-block" }}
          />
        </div>

        {/* Progress Bar */}
        <div className="relative h-2 w-full min-w-0 shrink-0 sm:h-[11px]">
          <div className="absolute top-0 left-0 h-full w-full rounded-[12px] bg-[#dfdfdf]" />
          <div
            className="absolute top-0 left-0 h-full rounded-[12px] bg-[#2c492e] transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Messages - responsive width, min height for animation */}
        <div className="relative h-16 w-full min-w-0 overflow-hidden text-center font-dm-sans text-[13px] font-medium sm:h-20 sm:text-[14px] lg:h-[80px] lg:text-[16px]">
          <p
            key={messageIndex}
            className={cn(
              "absolute inset-0 flex items-center justify-center px-2 leading-snug text-[#333] transition-all duration-600 ease-out [font-variation-settings:'opsz'_14] sm:px-4",
              isAnimating ? "-translate-x-full opacity-0" : "translate-x-0 opacity-100",
            )}
          >
            {loadingMessages[messageIndex]}
          </p>
          <p
            key={`next-${messageIndex}`}
            className={cn(
              "absolute inset-0 flex items-center justify-center px-2 leading-snug text-[#333] transition-all duration-600 ease-out [font-variation-settings:'opsz'_14] sm:px-4",
              isAnimating ? "translate-x-0 opacity-100" : "translate-x-full opacity-0",
            )}
          >
            {loadingMessages[(messageIndex + 1) % loadingMessages.length]}
          </p>
        </div>
      </div>
    </div>
  );
};
