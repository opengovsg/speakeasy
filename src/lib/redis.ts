import { RedisStore } from "@hono-rate-limiter/redis";
import { Redis } from "@upstash/redis";
import type { Store } from "hono-rate-limiter";

import { getEnv } from "./env.js";

export const createStore = (prefix: string): Store => {
  const redis = Redis.fromEnv();
  const envPrefix = `${getEnv().NODE_ENV}:${prefix}`;

  return new RedisStore({ client: redis, prefix: envPrefix });
};
