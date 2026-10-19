/**
 * Environment variable validation and access.
 * Import this module to ensure all required env vars are present.
 */

import { z } from "zod";

// Schema for environment variables
const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"] as const).default("development"),

    // Vercel AI Gateway — used for AI improvement (optional on Vercel when using OIDC)
    AI_GATEWAY_API_KEY: z.string().min(1).optional(),

    // Upstash Redis (required for rate limiting)
    // Must be the REST API URL (https://...), NOT the Redis connection string (rediss://...)
    KV_REST_API_URL: z.string().url(),
    KV_REST_API_TOKEN: z.string().min(1),
  })
  .refine(
    (data) => {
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
    (data) => Boolean(data.AI_GATEWAY_API_KEY) || process.env.VERCEL === "1",
    {
      message:
        "AI_GATEWAY_API_KEY is required outside Vercel deployments (on Vercel, OIDC auth can be used instead).",
      path: ["AI_GATEWAY_API_KEY"],
    },
  );

// Parse and validate environment variables
const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error(`Invalid environment variables: ${parsed.error.message}`);
}

const validatedEnv = parsed.data;

export const env = {
  isProduction: validatedEnv.NODE_ENV === "production",
  NODE_ENV: validatedEnv.NODE_ENV,

  // Upstash Redis (required for rate limiting)
  upstash: {
    url: validatedEnv.KV_REST_API_URL,
    token: validatedEnv.KV_REST_API_TOKEN,
  },

  // Vercel AI Gateway (https://vercel.com/docs/ai-gateway)
  aiGateway: {
    apiKey: validatedEnv.AI_GATEWAY_API_KEY,
  },
} as const;
