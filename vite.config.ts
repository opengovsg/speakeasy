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
      if (!process.env.KV_REST_API_URL) {
        errors.push("KV_REST_API_URL is required");
      }
      if (!process.env.KV_REST_API_TOKEN) {
        errors.push("KV_REST_API_TOKEN is required");
      }

      // Required for API functionality: either direct OpenAI or Vercel AI Gateway
      const hasOpenAI = !!process.env.OPENAI_API_KEY;
      const hasGateway = !!process.env.AI_GATEWAY_API_KEY;
      if (!hasOpenAI && !hasGateway) {
        errors.push(
          "Either OPENAI_API_KEY or AI_GATEWAY_API_KEY is required (use AI_GATEWAY_API_KEY when using Vercel AI Gateway)",
        );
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
