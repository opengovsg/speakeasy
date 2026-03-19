export const allModes = {
  verySmallMobile: {
    name: "Very Small Mobile",
    viewport: { width: 375, height: 900 },
  },
  mobile: {
    name: "Mobile",
    viewport: { width: 390, height: 900 },
  },
  tablet: {
    name: "Tablet",
    viewport: { width: 768, height: 900 },
  },
  desktop: {
    name: "Desktop",
    viewport: { width: 1280, height: 900 },
  },
} as const;

