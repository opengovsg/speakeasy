import { useState, useEffect } from "react";
import imgRectangle from "@/assets/e18e45fef349f1b2b1dab47f4889f753259eaee6.png";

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
  const [rotation, setRotation] = useState(0);
  const [progress, setProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (!isVisible) {
      setRotation(0);
      setProgress(0);
      setMessageIndex(0);
      setIsAnimating(false);
      return;
    }

    // Rotate image 90 degrees every 0.5 seconds
    const rotationInterval = setInterval(() => {
      setRotation((prev) => (prev + 90) % 360);
    }, 500);

    // Animate progress bar
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return prev + 1;
      });
    }, 100);

    // Cycle through messages every 2 seconds with animation
    const messageInterval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        setMessageIndex((prev) => (prev + 1) % loadingMessages.length);
        setIsAnimating(false);
      }, 300); // Half of the animation duration
    }, 4000); // Changed from 2000 to 4000 for 2 seconds longer display

    return () => {
      clearInterval(rotationInterval);
      clearInterval(progressInterval);
      clearInterval(messageInterval);
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 backdrop-blur-[4px] bg-[rgba(242,244,241,0.6)] flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">
      <div className="flex flex-col gap-4 sm:gap-[27px] items-center w-full max-w-[450px] min-w-0">
        {/* Rotating Image */}
        <div
          className="h-14 w-[58px] sm:h-[81px] sm:w-[85px] relative shrink-0 transition-transform duration-500 ease-in-out"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <img
              alt=""
              className="absolute h-[413.42%] left-[-47.65%] max-w-none top-[-191.9%] w-[541.18%]"
              src={imgRectangle}
            />
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 sm:h-[11px] relative shrink-0 w-full min-w-0">
          <div className="absolute bg-[#dfdfdf] h-full left-0 rounded-[12px] top-0 w-full" />
          <div
            className="absolute bg-[#2c492e] h-full left-0 rounded-[12px] top-0 transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Messages - responsive width, min height for animation */}
        <div className="relative w-full min-w-0 h-16 sm:h-20 lg:h-[80px] overflow-hidden font-dm-sans font-medium text-[13px] sm:text-[14px] lg:text-[16px] text-center">
          <p
            key={messageIndex}
            className={cn(
              "absolute inset-0 flex items-center justify-center px-2 sm:px-4 text-[#333] transition-all duration-600 ease-out [font-variation-settings:'opsz'_14] leading-snug",
              isAnimating ? "-translate-x-full opacity-0" : "translate-x-0 opacity-100",
            )}
          >
            {loadingMessages[messageIndex]}
          </p>
          <p
            key={`next-${messageIndex}`}
            className={cn(
              "absolute inset-0 flex items-center justify-center px-2 sm:px-4 text-[#333] transition-all duration-600 ease-out [font-variation-settings:'opsz'_14] leading-snug",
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
