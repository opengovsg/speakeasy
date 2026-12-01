import { useEffect, useState } from "react";
import { TypeAnimation } from "react-type-animation";

export const LoadingOverlay = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Keep the bar responsive while loading: start quickly, then slow down.
    // Also, make the "time to reach 100%" longer to better match slower operations.
    const durationMs = 15_000;
    const start = performance.now();

    // Fast at the beginning, slower near the end (ease-out).
    const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

    // ~30fps updates to keep the bar smooth without re-rendering too aggressively.
    // 33ms ≈ 30fps: updates progress bar smoothly without unnecessary renders
    const intervalMs = 33;

    const intervalId = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const t = Math.min(Math.max(elapsed / durationMs, 0), 1);
      const eased = easeOutCubic(t);
      setProgress(eased * 100);

      if (t >= 1) {
        window.clearInterval(intervalId);
      }
    }, intervalMs);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const messageText = "Making your text easier to read...";

  return (
    <div
      autoFocus
      aria-busy="true"
      aria-live="polite"
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-overlay pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] backdrop-blur-xs"
    >
      <div className="flex w-full max-w-[450px] min-w-0 flex-col items-center gap-2 sm:gap-[24px]">
        {/* Progress Bar */}
        <div className="relative h-2 w-full min-w-0 shrink-0 sm:h-[11px]">
          <div className="absolute top-0 left-0 size-full rounded-[12px] bg-progress-track" />
          <div
            className="absolute top-0 left-0 h-full rounded-[12px] bg-brand"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Typing message below progress bar — single message, slower typing */}
        <div className="flex w-full min-w-0 shrink-0 items-center justify-center overflow-hidden text-[13px] font-medium text-ink-body-soft sm:text-[14px] lg:text-[16px]">
          <TypeAnimation
            sequence={[messageText]}
            wrapper="span"
            speed={5}
            cursor={false}
            className="block max-w-full overflow-hidden text-center whitespace-nowrap"
            style={{ display: "inline-block", minHeight: "1.5em" }}
          />
        </div>
      </div>
    </div>
  );
};
