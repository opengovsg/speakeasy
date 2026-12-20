import e18ePlugin from "@e18e/eslint-plugin";
import { configs as regexpConfigs } from "eslint-plugin-regexp";
import { defineConfig } from "oxlint";
import oxlintTailwindcss from "oxlint-tailwindcss/config";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import react from "ultracite/oxlint/react";

const reactDoctor = selectJsPlugins(["react-doctor"]);

// Same e18e skips as opengovsg/starter-kit: covered by ultracite, needs the
// type checker, or fights unicorn's code-point rules.
const e18eSkip = new Set([
  "no-indexof-equality",
  "prefer-array-at",
  "prefer-array-some",
  "prefer-date-now",
  "prefer-exponentiation-operator",
  "prefer-flatmap-over-map-flat",
  "prefer-includes",
  "prefer-nullish-coalescing",
  "prefer-object-has-own",
  "prefer-regex-test",
  "prefer-spread-syntax",
  "prefer-string-fromcharcode",
]);

const e18eRules = Object.fromEntries(
  Object.keys(e18ePlugin.rules).flatMap((rule) =>
    e18eSkip.has(rule) ? [] : [[`e18e/${rule}`, "error" as const]]
  )
);

const regexpRules = Object.fromEntries(
  Object.entries(regexpConfigs.recommended.rules).flatMap(([rule, level]) =>
    level === "off" ? [] : [[rule, "error" as const]]
  )
);

// Ultracite enables the native jsdoc plugin; bun lint cannot run those rules.
const coreConfig = {
  ...core,
  plugins: core.plugins.filter((plugin) => plugin !== "jsdoc"),
};

export default defineConfig({
  // bun lint does not carry `env` through `extends`.
  env: core.env,
  extends: [coreConfig, react, antiSlop, reactDoctor, oxlintTailwindcss()],
  ignorePatterns: [
    ...core.ignorePatterns,
    "scripts/benchmark-reading-ease.ts",
    "scripts/benchmark/**",
    "scripts/benchmark-inputs/**",
  ],
  jsPlugins: [
    ...reactDoctor.jsPlugins,
    "@e18e/eslint-plugin",
    "eslint-plugin-regexp",
    "oxlint-tailwindcss",
    { name: "jsdoc-js", specifier: "eslint-plugin-jsdoc" },
  ],
  options: { reportUnusedDisableDirectives: "error", typeAware: true },
  plugins: coreConfig.plugins,
  rules: {
    ...e18eRules,
    ...regexpRules,
    "eslint/func-style": "off",
    "import/no-cycle": ["error", { maxDepth: 3 }],
    "max-depth": ["error", { max: 4 }],
    "no-implicit-coercion": "error",
    "jsdoc-js/check-access": "error",
    "jsdoc-js/check-property-names": "error",
    "jsdoc-js/check-tag-names": "error",
    "jsdoc-js/empty-tags": "error",
    "jsdoc-js/implements-on-classes": "error",
    "jsdoc-js/no-blank-blocks": "error",
    "jsdoc-js/no-defaults": "error",
    "jsdoc-js/require-param": "off",
    "jsdoc-js/require-param-description": "error",
    "jsdoc-js/require-param-name": "error",
    "jsdoc-js/require-param-type": "off",
    "jsdoc-js/require-property": "error",
    "jsdoc-js/require-property-description": "error",
    "jsdoc-js/require-property-name": "error",
    "jsdoc-js/require-property-type": "error",
    "jsdoc-js/require-returns": "off",
    "jsdoc-js/require-returns-description": "error",
    "jsdoc-js/require-returns-type": "off",
    "jsdoc-js/require-throws-description": "error",
    "jsdoc-js/require-throws-type": "error",
    "jsdoc-js/require-yields": "error",
    "jsdoc-js/require-yields-description": "error",
    "jsdoc-js/require-yields-type": "error",
    "jsdoc/check-access": "off",
    "jsdoc/check-property-names": "off",
    "jsdoc/check-tag-names": "off",
    "jsdoc/empty-tags": "off",
    "jsdoc/implements-on-classes": "off",
    "jsdoc/no-blank-blocks": "off",
    "jsdoc/no-defaults": "off",
    "jsdoc/require-param": "off",
    "jsdoc/require-param-description": "off",
    "jsdoc/require-param-name": "off",
    "jsdoc/require-param-type": "off",
    "jsdoc/require-property": "off",
    "jsdoc/require-property-description": "off",
    "jsdoc/require-property-name": "off",
    "jsdoc/require-property-type": "off",
    "jsdoc/require-returns": "off",
    "jsdoc/require-returns-description": "off",
    "jsdoc/require-returns-type": "off",
    "jsdoc/require-throws-description": "off",
    "jsdoc/require-throws-type": "off",
    "jsdoc/require-yields": "off",
    "jsdoc/require-yields-description": "off",
    "jsdoc/require-yields-type": "off",
    "no-restricted-imports": [
      "error",
      {
        paths: [
          {
            importNames: ["forwardRef", "useContext"],
            message:
              "React 19: ref is a normal prop (do not use forwardRef). Read context with use(), not useContext().",
            name: "react",
          },
        ],
      },
    ],
    "no-restricted-properties": [
      "error",
      {
        message: "React 19: ref is a normal prop.",
        object: "React",
        property: "forwardRef",
      },
      {
        message: "React 19: read context with use(), not useContext().",
        object: "React",
        property: "useContext",
      },
    ],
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
    "typescript/consistent-type-imports": [
      "error",
      { fixStyle: "separate-type-imports", prefer: "type-imports" },
    ],
    "typescript/no-misused-promises": ["error", { checksVoidReturn: { attributes: true } }],
    "typescript/no-unnecessary-condition": ["error", { allowConstantLoopConditions: true }],
    // Ultracite 8.4 turns this on; bun lint does not support it yet.
    "typescript/no-unsafe-class-instance-assignment": "off",
    "typescript/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    "typescript/prefer-optional-chain": "error",
    // Vite SPA: nothing renders on a server, so browser globals are always there.
    "react-doctor/no-unguarded-browser-global-in-render-or-hook-init": "off",
    "unicorn/filename-case": "off",
  },
  settings: {
    ...jsPluginSettings,
    tailwindcss: { entryPoint: "src/index.css" },
  },
});
