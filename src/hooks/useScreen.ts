import { useMediaQuery } from "usehooks-ts";

const DESKTOP_MIN_WIDTH_PX = 1024;

/**
 * Screen breakpoint helpers.
 *
 * This is intentionally boolean-based (matchMedia) to avoid re-rendering on pixel-level width changes.
 */
export const useScreen = () => {
  const isDesktop = useMediaQuery(`(min-width: ${DESKTOP_MIN_WIDTH_PX}px)`, {
    defaultValue: false,
    // This app is client-rendered, but we keep this SSR-safe option anyway.
    initializeWithValue: true,
  });

  return {
    isDesktop,
  };
};
