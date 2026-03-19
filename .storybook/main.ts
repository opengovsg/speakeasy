import path from "path";
import { fileURLToPath } from "url";

import type { StorybookConfig } from "@storybook/react-vite";

const storybookDir = path.dirname(fileURLToPath(import.meta.url));

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.@(ts|tsx|js|jsx|mdx)"],
  async viteFinal(viteConfig) {
    return {
      ...viteConfig,
      resolve: {
        ...(viteConfig.resolve ?? {}),
        alias: {
          ...(typeof viteConfig.resolve?.alias === "object" ? viteConfig.resolve.alias : {}),
          "@": path.resolve(storybookDir, "../src"),
        },
      },
    };
  },
};

export default config;

