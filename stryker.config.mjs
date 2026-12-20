// Set STRYKER_SHARD=<index> to mutate one slice (CI runs each in parallel); unset mutates everything.
// The last shard is "everything else", so new folders are never left out of every shard.
const SHARDS = [
  ["api/**/*.ts", "src/{hooks,stores}/**/*.{ts,tsx}"],
  ["src/lib/**/*.{ts,tsx}"],
  ["src/**/*.{ts,tsx}", "!src/{hooks,lib,stores}/**"],
];

// Untested or non-logic code; add a file's tests before removing it from here.
const EXCLUDE = [
  "!**/*.{test,stories}.{ts,tsx}",
  "!**/*.tla.ts",
  "!**/*.d.ts",
  "!**/*.tear.ts",
  "!src/{components,views,pages,styles,constants}/**",
  "!src/main.tsx",
  "!src/utils/{allWhitelistedWords,acronymLists,jargonWordLists}.ts",
  "!src/hooks/{useBaseEditor,useDialog,useEditorFocus,usePresence,useReplacementTooltip}.ts",
  "!src/lib/{aiGateway,apiErrors,changeTypes,cn,editorBlockFormat,env,inputGuardrail,lazyWithPreload,redis,toast}.ts",
  "!src/lib/replacements/**",
  "!src/stores/appStore.ts",
  "!src/utils/{jargon,plural}.ts",
];

const shard = process.env.STRYKER_SHARD;
const shardIndex = Number(shard);

if (shard !== undefined && !Object.hasOwn(SHARDS, shardIndex)) {
  throw new Error(`STRYKER_SHARD must be 0-${SHARDS.length - 1}, got ${shard}`);
}

const include = shard === undefined ? ["api/**/*.ts", "src/**/*.{ts,tsx}"] : SHARDS[shardIndex];

export default {
  // --bail: a killed mutant stops at the first failing test instead of running the whole suite.
  commandRunner: { command: "bun test --bail" },
  ignorePatterns: ["storybook-static", "dist", ".conductor", ".deepsec", "reports"],
  mutate: [...include, ...EXCLUDE],
  reporters: ["clear-text", "progress", "html", "json"],
  testRunner: "command",
  thresholds: { break: 80, high: 90, low: 80 },
};
