/**
 * Environment variable validation and access.
 * Import this module to ensure all required env vars are present.
 */

import { z } from "zod";

const isProduction = process.env.NODE_ENV === "production";

// Schema for environment variables
const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"] as const).default("development"),

    // Pair Foundry (https://engine.pair.gov.sg/) — used for AI improvement
    PAIR_FOUNDRY_API_KEY: z.string().min(1, "PAIR_FOUNDRY_API_KEY is required"),

    // Upstash Redis (required in production for rate limiting)
    // Must be the REST API URL (https://...), NOT the Redis connection string (rediss://...)
    KV_REST_API_URL: z.string().url().optional(),
    KV_REST_API_TOKEN: z.string().min(1).optional(),
  })
  .refine(
    (data) => {
      if (!data.KV_REST_API_URL) return true;
      if (
        data.KV_REST_API_URL.startsWith("redis://") ||
        data.KV_REST_API_URL.startsWith("rediss://")
      ) {
        return false;
      }
      return data.KV_REST_API_URL.startsWith("https://");
    },
    {
      message:
        "KV_REST_API_URL must be the Upstash REST API URL (https://...). Use the REST URL from the Upstash console, not the Redis connection string (rediss://...).",
    },
  )
  .refine(
    (data) => {
      // In production, Upstash must be configured
      if (data.NODE_ENV === "production") {
        return data.KV_REST_API_URL && data.KV_REST_API_TOKEN;
      }
      return true;
    },
    {
      message: "KV_REST_API_URL and KV_REST_API_TOKEN are required in production",
    },
  );

// Parse and validate environment variables
const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error(`Invalid environment variables: ${parsed.error.message}`);
}

const validatedEnv = parsed.data;

// Export validated env vars with proper typing
export const env = {
  isProduction,

  // Upstash Redis (required in production, optional in development)
  upstash: {
    url: validatedEnv.KV_REST_API_URL,
    token: validatedEnv.KV_REST_API_TOKEN,
    isConfigured: !!(validatedEnv.KV_REST_API_URL && validatedEnv.KV_REST_API_TOKEN),
  },

  // Pair Foundry (https://engine.pair.gov.sg/)
  pairFoundry: {
    apiKey: validatedEnv.PAIR_FOUNDRY_API_KEY,
  },
} as const;
