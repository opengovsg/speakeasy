import type { Preview } from "@storybook/react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";

import "../src/index.css";
import { allModes } from "./modes";

const queryClient = new QueryClient({
  defaultOptions: {
    mutations: {
      retry: false, // Match app behavior for deterministic Storybook interactions
    },
  },
});

const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: "^on[A-Z].*" },
    controls: {
      expanded: true,
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
    chromatic: {
      // Clip screenshots to the configured viewport height (prevents capturing below the fold).
      cropToViewport: true,
      modes: {
        verySmallMobile: allModes.verySmallMobile,
        mobile: allModes.mobile,
        tablet: allModes.tablet,
        desktop: allModes.desktop,
      },
    },
  },
  decorators: [
    (Story) =>
      createElement(
        // Ensure `100%`/`flex-1` layouts behave in Storybook by giving the story area
        // an explicit height matching the viewport Chromatic sets.
        "div",
        { style: { height: "100vh", overflow: "hidden" } },
        createElement(
          QueryClientProvider,
          { client: queryClient },
          createElement(
            MemoryRouter,
            // Minimal router context for any `Link`/`useNavigate` usage in your Views.
            null,
            // `Story` is a component-like function; rendering it returns the story element.
            createElement(Story),
          ),
        ),
      ),
  ],
};

export default preview;
