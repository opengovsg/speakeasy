import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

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
      const isDeployment =
        (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "development") ||
        process.env.CI === "true";

      if (!isDeployment) {
        console.log("⏭️  Skipping env validation (local build)");
        return;
      }

      const errors: string[] = [];

      // Required in production for rate limiting
      if (!process.env.UPSTASH_REDIS_REST_URL) {
        errors.push("UPSTASH_REDIS_REST_URL is required");
      }
      if (!process.env.UPSTASH_REDIS_REST_TOKEN) {
        errors.push("UPSTASH_REDIS_REST_TOKEN is required");
      }

      // Required for API functionality
      if (!process.env.OPENAI_API_KEY) {
        errors.push("OPENAI_API_KEY is required");
      }

      if (errors.length > 0) {
        throw new Error(`❌ Environment validation failed:\n  - ${errors.join("\n  - ")}`);
      }

      console.log("✅ Environment variables validated successfully");
    },
  };
}

export default defineConfig({
  plugins: [envValidationPlugin(), react(), tailwindcss()],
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
