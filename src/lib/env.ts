/**
 * Environment variable validation and access.
 * Import this module to ensure all required env vars are present.
 */

import { z } from "zod";

const isProduction = process.env.NODE_ENV === "production";

// Schema for environment variables
const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

    // OpenAI
    OPENAI_API_KEY: z.string().optional(),

    // Upstash Redis (required in production for rate limiting)
    UPSTASH_REDIS_REST_URL: z.string().url().optional(),
    UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  })
  .refine(
    (data) => {
      // In production, Upstash must be configured
      if (data.NODE_ENV === "production") {
        return data.UPSTASH_REDIS_REST_URL && data.UPSTASH_REDIS_REST_TOKEN;
      }
      return true;
    },
    {
      message: "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required in production",
    },
  )
  .refine(
    (data) => {
      // In production, OpenAI API key is required
      if (data.NODE_ENV === "production") {
        return !!data.OPENAI_API_KEY;
      }
      return true;
    },
    {
      message: "OPENAI_API_KEY is required in production",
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
    url: validatedEnv.UPSTASH_REDIS_REST_URL,
    token: validatedEnv.UPSTASH_REDIS_REST_TOKEN,
    isConfigured: !!(validatedEnv.UPSTASH_REDIS_REST_URL && validatedEnv.UPSTASH_REDIS_REST_TOKEN),
  },

  // OpenAI
  openai: {
    apiKey: validatedEnv.OPENAI_API_KEY,
  },
} as const;
