import ultracite from "ultracite/oxfmt";

export default {
  ...ultracite,
  ignorePatterns: [...ultracite.ignorePatterns, "**/.agents/**", "**/scripts/benchmark-inputs/**"],
  printWidth: 100,
  sortTailwindcss: {
    ...ultracite.sortTailwindcss,
    preserveWhitespace: true,
    stylesheet: "./src/index.css",
  },
};
