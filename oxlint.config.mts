import { defineConfig } from "oxlint";
import oxlintTailwindcss from "oxlint-tailwindcss/config";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import react from "ultracite/oxlint/react";

const reactDoctor = selectJsPlugins(["react-doctor"]);

// bun lint has no jsdoc rules.
const coreWithoutJsdoc = {
  ...core,
  plugins: core.plugins?.filter((plugin) => plugin !== "jsdoc"),
  rules: Object.fromEntries(
    Object.entries(core.rules ?? {}).filter(([rule]) => !rule.startsWith("jsdoc/"))
  ),
};

export default defineConfig({
  // oxlint does not carry `env` through `extends`.
  env: core.env,
  extends: [coreWithoutJsdoc, react, antiSlop, reactDoctor, oxlintTailwindcss()],
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    "scripts/benchmark-reading-ease.ts",
    "scripts/benchmark-inputs/**",
  ],
  jsPlugins: [...(reactDoctor.jsPlugins ?? []), "@e18e/eslint-plugin", "oxlint-tailwindcss"],
  options: { typeAware: true },
  overrides: [
    {
      files: [
        "**/*.{test,spec,test-d,spec-d}.{ts,tsx,js,jsx,mts,cts,mjs,cjs}",
        "**/__tests__/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}",
      ],
      rules: {
        // Type-aware linting does not type Bun's expect() matchers.
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-member-access": "off",
        "typescript/no-unsafe-return": "off",
      },
    },
  ],
  rules: {
    // e18e performance (skip modernization — overlaps ultracite unicorn/typescript)
    "e18e/no-spread-in-reduce": "error",
    "e18e/prefer-array-from-map": "error",
    "e18e/prefer-array-some": "error",
    "e18e/prefer-date-now": "error",
    "e18e/prefer-regex-test": "error",
    "e18e/prefer-static-regex": "error",
    "e18e/prefer-string-fromcharcode": "error",
    "e18e/prefer-timer-args": "error",
    "eslint/func-style": "off",
    "import/no-cycle": ["error", { maxDepth: 3 }],
    "tailwindcss/consistent-variant-order": "error",
    "tailwindcss/enforce-canonical": "error",
    "tailwindcss/enforce-consistent-important-position": "error",
    "tailwindcss/enforce-consistent-variable-syntax": "error",
    "tailwindcss/enforce-negative-arbitrary-values": "error",
    "tailwindcss/enforce-shorthand": "error",
    "tailwindcss/enforce-sort-order": "error",
    "tailwindcss/no-conflicting-classes": "error",
    "tailwindcss/no-contradicting-variants": "error",
    "tailwindcss/no-dark-without-light": "error",
    "tailwindcss/no-deprecated-classes": "error",
    "tailwindcss/no-duplicate-classes": "error",
    "tailwindcss/no-dynamic-classes": "error",
    "tailwindcss/no-hardcoded-colors": "error",
    "tailwindcss/no-unknown-classes": "error",
    "tailwindcss/no-unnecessary-arbitrary-value": "error",
    "tailwindcss/no-unnecessary-whitespace": "error",
    "unicorn/filename-case": "off",
  },
  settings: {
    ...jsPluginSettings,
    tailwindcss: { entryPoint: "src/index.css" },
  },
});
