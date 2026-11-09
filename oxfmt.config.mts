import { defineConfig } from "oxfmt";

export default defineConfig({
  arrowParens: "always",
  bracketSameLine: false,
  bracketSpacing: true,
  endOfLine: "lf",
  ignorePatterns: [
    "**/.agents/**",
    "**/scripts/benchmark-inputs/**",
    "**/node_modules/**",
    "**/dist/**",
  ],
  jsxSingleQuote: false,
  printWidth: 100,
  proseWrap: "never",
  quoteProps: "as-needed",
  semi: true,
  singleQuote: false,
  sortImports: {
    ignoreCase: true,
    newlinesBetween: true,
    order: "asc",
  },
  sortPackageJson: true,
  sortTailwindcss: {
    functions: ["clsx", "cva", "tw", "twMerge", "cn", "twJoin", "tv"],
    preserveWhitespace: true,
    stylesheet: "./src/index.css",
  },
  tabWidth: 2,
  trailingComma: "es5",
  useTabs: false,
});
