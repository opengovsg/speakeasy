import { type Store } from "hono-rate-limiter";
import { RedisStore } from "@hono-rate-limiter/redis";
import { Redis } from "@upstash/redis";

export const createStore = (prefix: string): Store => {
  const redis = Redis.fromEnv();
  return new RedisStore({ client: redis, prefix });
};
