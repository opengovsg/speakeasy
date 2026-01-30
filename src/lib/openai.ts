import { createGateway, generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import type { z } from "zod";
import { env } from "./env";

// =============================================================================
// AI Gateway Configuration
// =============================================================================

// Use Vercel AI Gateway when configured; otherwise OpenAI directly
const gateway = env.gateway.isConfigured
  ? createGateway({ apiKey: env.gateway.apiKey ?? "" })
  : null;

/**
 * Available model identifiers
 */
export type ModelId = "gpt-4o-mini";

/**
 * Configuration options for generateStructuredOutput
 */
export interface GenerateStructuredOutputOptions<T extends z.ZodType> {
  /** Zod schema defining the expected output structure */
  schema: T;
  /** System prompt that sets the AI's behavior and context */
  systemPrompt: string;
  /** User prompt containing the specific request/input */
  userPrompt: string;
  /** Model to use (defaults to gpt-4o-mini) */
  model?: ModelId;
  /** Temperature for response variability (0-2, defaults to 0.7) */
  temperature?: number;
}

/**
 * Generic function to generate structured output from OpenAI.
 * Uses Vercel AI Gateway when configured, falls back to direct OpenAI.
 *
 * @param options - Configuration including schema, prompts, and model settings
 * @returns The validated output matching the provided schema
 */
export const generateStructuredOutput = async <T extends z.ZodType>(
  options: GenerateStructuredOutputOptions<T>,
): Promise<{ output: z.infer<T> }> => {
  const {
    schema,
    systemPrompt,
    userPrompt,
    model: modelId = "gpt-4o-mini",
    temperature = 0.7,
  } = options;

  const model = gateway ? gateway(`openai/${modelId}`) : openai(modelId);

  const { object, usage } = await generateObject({
    model,
    schema,
    system: systemPrompt,
    prompt: userPrompt,
    temperature,
  });

  // Log usage for debugging (server-side only, not exposed to clients)
  console.log("AI Usage:", usage);

  // Cast is safe: generateObject validates against schema before returning
  return { output: object as z.infer<T> };
};
