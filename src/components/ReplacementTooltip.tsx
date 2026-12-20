interface ReplacementTooltipProps {
  content: string;
  x: number;
  y: number;
}

export const ReplacementTooltip = ({ content, x, y }: ReplacementTooltipProps) => (
  <div
    className="pointer-events-none fixed z-50 max-w-[min(90vw,280px)] -translate-x-1/2 -translate-y-full rounded bg-brand px-2.5 py-1.5 text-[12px] text-white shadow-lg sm:max-w-none sm:px-3 sm:whitespace-nowrap"
    style={{
      left: x,
      top: y,
    }}
  >
    {content}
    <div className="absolute bottom-0 left-1/2 size-0 -translate-x-1/2 translate-y-full border-x-4 border-t-4 border-transparent border-t-brand" />
  </div>
);
