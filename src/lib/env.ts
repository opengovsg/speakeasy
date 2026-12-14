import { Result, Schema } from "effect";

import { envSchema } from "./schema.js";

const parsed = Schema.decodeUnknownResult(envSchema)(process.env);

if (Result.isFailure(parsed)) {
  console.error("❌ Invalid environment variables:", parsed.failure.message);
  throw new Error(`Invalid environment variables: ${parsed.failure.message}`);
}

const validatedEnv = parsed.success;

export const env = {
  NODE_ENV: validatedEnv.NODE_ENV,

  // Vercel AI Gateway (https://vercel.com/docs/ai-gateway)
  aiGateway: {
    apiKey: validatedEnv.AI_GATEWAY_API_KEY,
  },

  isProduction: validatedEnv.NODE_ENV === "production",

  // Upstash Redis (required for rate limiting)
  upstash: {
    token: validatedEnv.KV_REST_API_TOKEN,
    url: validatedEnv.KV_REST_API_URL,
  },
} as const;
