import type { Preview } from "@storybook/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";

import "../src/index.css";
import { allModes } from "./modes";

const queryClient = new QueryClient({
  defaultOptions: {
    mutations: {
      // Match app behavior for deterministic Storybook interactions
      retry: false,
    },
  },
});

const preview: Preview = {
  decorators: [
    (Story) =>
      createElement(
        QueryClientProvider,
        { client: queryClient },
        createElement(
          MemoryRouter,
          // Minimal router context for any `Link`/`useNavigate` usage in your Views.
          null,
          // `Story` is a component-like function; rendering it returns the story element.
          createElement(Story)
        )
      ),
  ],
  parameters: {
    actions: { argTypesRegex: "^on[A-Z].*" },
    chromatic: {
      // Clip screenshots to the configured viewport height (prevents capturing below the fold).
      cropToViewport: true,
      modes: {
        desktop: allModes.desktop,
        mobile: allModes.mobile,
        tablet: allModes.tablet,
        verySmallMobile: allModes.verySmallMobile,
      },
    },
    controls: {
      expanded: true,
      matchers: {
        color: /(?<prop>background|color)$/iu,
        date: /Date$/u,
      },
    },
  },
};

export default preview;
