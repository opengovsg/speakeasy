import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import type { Preview } from "@storybook/react";

import "../src/index.css";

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
  },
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
          createElement(Story),
        ),
      ),
  ],
};

export default preview;

