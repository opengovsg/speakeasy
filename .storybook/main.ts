import path from "node:path";

import type { StorybookConfig } from "@storybook/react-vite";

const storybookDir = import.meta.dirname;

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.@(ts|tsx|js|jsx|mdx)"],
  viteFinal(viteConfig) {
    const alias = {
      "@": path.resolve(storybookDir, "../src"),
    } satisfies Record<string, string>;

    const existingAlias = viteConfig.resolve?.alias;

    if (existingAlias !== undefined && !Array.isArray(existingAlias)) {
      Object.assign(alias, existingAlias);
    }

    return {
      ...viteConfig,
      resolve: {
        ...viteConfig.resolve,
        alias,
      },
    };
  },
};

export default config;
