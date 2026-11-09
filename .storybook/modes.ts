export const allModes = {
  desktop: {
    name: "Desktop",
    viewport: { height: 900, width: 1280 },
  },
  mobile: {
    name: "Mobile",
    viewport: { height: 900, width: 390 },
  },
  tablet: {
    name: "Tablet",
    viewport: { height: 900, width: 768 },
  },
  verySmallMobile: {
    name: "Very Small Mobile",
    viewport: { height: 900, width: 375 },
  },
} as const;
