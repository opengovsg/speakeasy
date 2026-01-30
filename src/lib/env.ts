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

    // OpenAI (direct — used when not using Vercel AI Gateway)
    OPENAI_API_KEY: z.string().optional(),

    // Vercel AI Gateway (optional; when set, OpenAI requests go through the gateway)
    // Create a key at https://vercel.com/d?to=/[team]/~/ai-gateway/api-keys
    AI_GATEWAY_API_KEY: z.string().optional(),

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
  )
  .refine(
    (data) => {
      // In production, either OpenAI direct or Vercel AI Gateway must be configured
      if (data.NODE_ENV === "production") {
        return !!data.OPENAI_API_KEY || !!data.AI_GATEWAY_API_KEY;
      }
      return true;
    },
    {
      message: "Either OPENAI_API_KEY or AI_GATEWAY_API_KEY is required in production",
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

  // OpenAI (direct key; used when not using gateway)
  openai: {
    apiKey: validatedEnv.OPENAI_API_KEY,
  },

  // Vercel AI Gateway — when set, use gateway for OpenAI instead of OPENAI_API_KEY
  gateway: {
    apiKey: validatedEnv.AI_GATEWAY_API_KEY,
    isConfigured: !!validatedEnv.AI_GATEWAY_API_KEY,
  },
} as const;
