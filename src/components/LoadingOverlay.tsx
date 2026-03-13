import { useState, useEffect } from "react";
import { TypeAnimation } from "react-type-animation";

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
}

export const LoadingOverlay = ({ isVisible, message: _message }: LoadingOverlayProps) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isVisible) return;

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return prev + 1;
      });
    }, 100);

    return () => clearInterval(progressInterval);
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(242,244,241,0.6)] pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] backdrop-blur-xs">
      <div className="flex w-full max-w-[450px] min-w-0 flex-col items-center gap-2 sm:gap-[24px]">
        {/* Progress Bar */}
        <div className="relative h-2 w-full min-w-0 shrink-0 sm:h-[11px]">
          <div className="absolute top-0 left-0 h-full w-full rounded-[12px] bg-[#dfdfdf]" />
          <div
            className="absolute top-0 left-0 h-full rounded-[12px] bg-[#2c492e] transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Typing message below progress bar — single message, slower typing */}
        <div className="flex w-full min-w-0 shrink-0 items-center justify-center overflow-hidden font-dm-sans text-[13px] font-medium text-[#333] sm:text-[14px] lg:text-[16px]">
          <TypeAnimation
            sequence={["Making your text easier to read..."]}
            wrapper="span"
            speed={5}
            cursor={false}
            className="block max-w-full overflow-hidden text-center whitespace-nowrap"
            style={{ minHeight: "1.5em", display: "inline-block" }}
          />
        </div>
      </div>
    </div>
  );
};
