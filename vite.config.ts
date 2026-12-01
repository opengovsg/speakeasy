import path from "node:path";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { redact } from "@tanstack/redact/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import type { Plugin } from "vite";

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

export default defineConfig({
  build: {
    outDir: "dist",
    target: "esnext",
  },
  plugins: [
    envValidationPlugin(),
    react(),
    redact(),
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
