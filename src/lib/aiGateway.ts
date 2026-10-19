import { createGateway, generateObject } from "ai";
import { z } from "zod";

import { env } from "./env";

export interface GenerateStructuredOptions<T> {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  model?: string;
  temperature?: number;
  abortSignal?: AbortSignal;
}

const gateway = createGateway({ apiKey: env.aiGateway.apiKey });

/**
 * Call Vercel AI Gateway with the given prompts and schema; returns the parsed object.
 * Prompts and schema are provided by the caller (prompts- and schema-agnostic).
 */
export const generateStructured = async <T>({
  systemPrompt,
  userPrompt,
  schema,
  model = "openai/gpt-4o-mini",
  temperature = 0.7,
  abortSignal,
}: GenerateStructuredOptions<T>): Promise<T> => {
  let raw: unknown;
  try {
    const response = await generateObject({
      model: gateway(model),
      system: systemPrompt,
      prompt: userPrompt,
      schema,
      temperature,
      abortSignal,
    });
    raw = response.object;
  } catch (error) {
    // Preserve AbortError so upstream guardrail logic can detect and handle it
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }

    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Failed to generate structured response: ${errorMessage}`);
  }

  if (raw == null) {
    throw new Error(
      "Model response could not be parsed. The model may have refused to respond or the response format was invalid.",
    );
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    console.error("Schema validation failed: " + z.treeifyError(parsed.error));
    throw new Error(
      "Model response could not be parsed. The model may have refused to respond or the response format was invalid.",
    );
  }

  return parsed.data;
};
