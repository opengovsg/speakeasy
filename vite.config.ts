import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { redact } from "@tanstack/redact/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, type Plugin } from "vite";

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
    name: "env-validation",
    buildStart() {
      // Only validate in CI or Vercel production/preview deployments, not local builds
      const isStorybook = process.env.STORYBOOK === "true";
      const isDeployment =
        (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "development") ||
        (process.env.CI === "true" && !isStorybook);

      if (!isDeployment) {
        console.log(`⏭️  Skipping env validation (${isStorybook ? "Storybook" : "local build"})`);
        return;
      }

      const errors: string[] = [];

      // Required in production for rate limiting
      if (!process.env.KV_REST_API_URL) {
        errors.push("KV_REST_API_URL is required");
      }
      if (!process.env.KV_REST_API_TOKEN) {
        errors.push("KV_REST_API_TOKEN is required");
      }

      // Required for API functionality: Pair Foundry
      if (!process.env.PAIR_FOUNDRY_API_KEY) {
        errors.push("PAIR_FOUNDRY_API_KEY is required (Pair Foundry)");
      }

      if (errors.length > 0) {
        throw new Error(`❌ Environment validation failed:\n  - ${errors.join("\n  - ")}`);
      }

      console.log("✅ Environment variables validated successfully");
    },
  };
}

export default defineConfig({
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
    extensions: [".js", ".jsx", ".ts", ".tsx", ".json"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: "esnext",
    outDir: "dist",
  },
  server: {
    port: 3000,
    open: true,
  },
});
