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
  ignorePatterns: core.ignorePatterns,
  jsPlugins: reactDoctor.jsPlugins,
  options: { typeAware: true },
  settings: jsPluginSettings,
  rules: {
    "import/no-cycle": ["error", { maxDepth: 3 }],
  },
});
