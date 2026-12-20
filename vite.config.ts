import path from "node:path";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { redact } from "@tanstack/redact/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import type { Plugin, PluginOption } from "vite";

/**
 * Vite plugin to validate environment variables at build time.
 * Fails the build if required env vars are missing in production/preview deployments.
 *
 * Only runs when:
 * - VERCEL_ENV is set (production/preview deployments on Vercel)
 * - Or CI=true (CI environments)
 *
 * Skipped for local development builds.
 */
function envValidationPlugin(): Plugin {
  return {
    buildStart() {
      // Only validate in CI or Vercel production/preview deployments, not local builds
      const isStorybook = process.env.STORYBOOK === "true";

      const vercelEnv = process.env.VERCEL_ENV;

      const isDeployment =
        (vercelEnv !== undefined && vercelEnv !== "development") ||
        (process.env.CI === "true" && !isStorybook);

      if (!isDeployment) {
        console.log(`⏭️  Skipping env validation (${isStorybook ? "Storybook" : "local build"})`);

        return;
      }

      const errors: string[] = [];

      // Required in production for rate limiting
      if (process.env.KV_REST_API_URL === undefined || process.env.KV_REST_API_URL.length === 0) {
        errors.push("KV_REST_API_URL is required");
      }

      if (
        process.env.KV_REST_API_TOKEN === undefined ||
        process.env.KV_REST_API_TOKEN.length === 0
      ) {
        errors.push("KV_REST_API_TOKEN is required");
      }

      // Required for API functionality: Vercel AI Gateway
      if (
        process.env.AI_GATEWAY_API_KEY === undefined ||
        process.env.AI_GATEWAY_API_KEY.length === 0
      ) {
        errors.push("AI_GATEWAY_API_KEY is required (Vercel AI Gateway)");
      }

      if (errors.length > 0) {
        throw new Error(`❌ Environment validation failed:\n  - ${errors.join("\n  - ")}`);
      }

      console.log("✅ Environment variables validated successfully");
    },
    name: "env-validation",
  };
}

function reactRuntime(): PluginOption {
  if (process.env.STORYBOOK === "true") {
    return null;
  }

  // Storybook renders with its own React. This alias compiles stories against
  // a second runtime whose hook dispatcher is never installed, so views throw.
  // SAFETY: redact() returns Vite plugins. Its published type is any.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- published return type is any
  return redact() as PluginOption;
}

export default defineConfig({
  // TipTap's prebundle imports these CJS shims as ESM. Without this, Vite serves
  // the raw CommonJS file and the editor never mounts.
  optimizeDeps: {
    include: [
      "use-sync-external-store/shim/index.js",
      "use-sync-external-store/shim/with-selector.js",
    ],
  },
  build: {
    outDir: "dist",
    target: "esnext",
  },
  plugins: [
    envValidationPlugin(),
    react(),
    reactRuntime(),
    babel({
      presets: [reactCompilerPreset()],
    }),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
    extensions: [".js", ".jsx", ".ts", ".tsx", ".json"],
  },
  server: {
    open: true,
    port: 3000,
  },
});
