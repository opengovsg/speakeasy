import { useEffect, useState } from "react";
import type { RefObject } from "react";

function eventTargetIsElement(target: EventTarget | null): target is HTMLElement {
  return target instanceof HTMLElement;
}

export const useReplacementTooltip = (containerRef: RefObject<HTMLDivElement | null>) => {
  const [tooltipContent, setTooltipContent] = useState<string | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const element = containerRef.current;

    if (element === null) {
      return () => {
        void 0;
      };
    }

    const handleMouseOver = (e: MouseEvent) => {
      if (!eventTargetIsElement(e.target)) {
        return;
      }

      const { target } = e;

      if (target.classList.contains("replacement-highlight")) {
        const { tooltip } = target.dataset;

        if (tooltip !== undefined && tooltip.length > 0) {
          setTooltipContent(tooltip);
          const rect = target.getBoundingClientRect();
          setTooltipPosition({
            x: rect.left + rect.width / 2,
            y: rect.top - 10,
          });
        }
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      if (!eventTargetIsElement(e.target)) {
        return;
      }

      const { target } = e;

      if (target.classList.contains("replacement-highlight")) {
        setTooltipContent(null);
      }
    };

    element.addEventListener("mouseover", handleMouseOver);
    element.addEventListener("mouseout", handleMouseOut);

    return () => {
      element.removeEventListener("mouseover", handleMouseOver);
      element.removeEventListener("mouseout", handleMouseOut);
    };
  }, [containerRef]);

  return { tooltipContent, tooltipPosition };
};
