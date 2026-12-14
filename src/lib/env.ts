import { Result, Schema } from "effect";

import { envSchema } from "./schema.js";

interface Env {
  readonly NODE_ENV: "development" | "production" | "test";
  readonly aiGateway: { readonly apiKey: string };
  readonly isProduction: boolean;
  readonly upstash: { readonly token: string; readonly url: string };
}

const readEnv = (): Env => {
  const parsed = Schema.decodeUnknownResult(envSchema)(process.env);

  if (Result.isFailure(parsed)) {
    console.error("❌ Invalid environment variables:", parsed.failure.message);
    throw new Error(`Invalid environment variables: ${parsed.failure.message}`);
  }

  const validatedEnv = parsed.success;

  return {
    NODE_ENV: validatedEnv.NODE_ENV,
    aiGateway: {
      apiKey: validatedEnv.AI_GATEWAY_API_KEY,
    },
    isProduction: validatedEnv.NODE_ENV === "production",
    upstash: {
      token: validatedEnv.KV_REST_API_TOKEN,
      url: validatedEnv.KV_REST_API_URL,
    },
  };
};

let cached: Env | undefined;

export const getEnv = (): Env => {
  cached ??= readEnv();

  return cached;
};
