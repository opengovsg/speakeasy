import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import react from "ultracite/oxlint/react";

const reactDoctor = selectJsPlugins(["react-doctor"]);

export default defineConfig({
  // oxlint does not carry `env` through `extends`.
  env: core.env,
  extends: [core, react, antiSlop, reactDoctor],
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    "scripts/benchmark-reading-ease.ts",
    "scripts/benchmark-inputs/**",
  ],
  jsPlugins: reactDoctor.jsPlugins,
  options: { typeAware: true },
  overrides: [
    {
      files: [
        "**/*.{test,spec,test-d,spec-d}.{ts,tsx,js,jsx,mts,cts,mjs,cjs}",
        "**/__tests__/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}",
      ],
      rules: {
        // oxlint-tsgolint does not type Bun's expect() matchers.
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-member-access": "off",
        "typescript/no-unsafe-return": "off",
      },
    },
  ],
  rules: {
    "eslint/func-style": "off",
    "import/no-cycle": ["error", { maxDepth: 3 }],
    "unicorn/filename-case": "off",
  },
  settings: jsPluginSettings,
});
