import { Hono } from "hono";
import { handle } from "hono/vercel";
import { rateLimiter, type Store } from "hono-rate-limiter";
import { RedisStore } from "@hono-rate-limiter/redis";
import { Redis } from "@upstash/redis";
import { generateImprovedText } from "../src/lib/openai";
import { calculateGradeLevel } from "../src/lib/gradeLevel";
import { env } from "../src/lib/env";
import type { GenerateImprovedRequest, GenerateImprovedResponse } from "../src/lib/types";

const app = new Hono().basePath("/api");

function createStore(prefix: string): Store | undefined {
  if (!env.upstash.isConfigured) {
    // In-memory store for local development (undefined = default in-memory)
    return undefined;
  }

  const redis = new Redis({
    url: env.upstash.url!,
    token: env.upstash.token!,
  });
  return new RedisStore({ client: redis, prefix });
}

// Per-IP rate limiter: 20 requests per minute per IP
const perIpLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  limit: 20, // max 20 requests per window per IP
  standardHeaders: "draft-6",
  keyGenerator: (c) => c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous",
  store: createStore("rl:ip:"),
});

// Global rate limiter: 100 requests per minute across all IPs (DDoS protection)
const globalLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  limit: 100, // max 100 requests per window total
  standardHeaders: "draft-6",
  keyGenerator: () => "global", // same key for all requests
  store: createStore("rl:global:"),
});

// Apply global limiter first, then per-IP limiter
app.use("/generate-improved", globalLimiter, perIpLimiter);

app.post("/generate-improved", async (c) => {
  try {
    const body = await c.req.json<GenerateImprovedRequest>();

    // Validate required fields
    if (!body.text && !body.htmlText) {
      return c.json({ error: "Missing text content" }, 400);
    }

    if (!body.targetGradeLevel) {
      return c.json({ error: "Missing targetGradeLevel" }, 400);
    }

    // Generate improved text using OpenAI
    const { output, debugPrompt, debugRawResponse } = await generateImprovedText(body);

    // Calculate achieved grade level from improved text
    const plainImprovedText = output.improvedText
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const achievedGradeLevel = calculateGradeLevel(plainImprovedText);

    const response: GenerateImprovedResponse = {
      improvedText: output.improvedText,
      changesMade: output.changesMade,
      criticalChanges: output.criticalChanges,
      replacements: output.replacements,
      achievedGradeLevel,
      simplificationNote: output.simplificationNote,
      debugPrompt,
      debugRawResponse,
    };

    return c.json(response);
  } catch (error) {
    console.error("Error generating improved version:", error);

    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";

    return c.json(
      {
        error: "Failed to generate improved version",
        details: errorMessage,
      },
      500,
    );
  }
});

// Health check endpoint
app.get("/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

export const config = {
  runtime: "edge",
};

export default handle(app);
