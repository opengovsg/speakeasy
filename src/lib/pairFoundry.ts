import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateObject } from "ai";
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

const pairFoundryProvider = () =>
  createOpenAICompatible({
    name: "pair-foundry",
    baseURL: "https://engine.pair.gov.sg/",
    apiKey: env.pairFoundry.apiKey,
    supportsStructuredOutputs: true,
  });

/**
 * Call Pair Foundry with the given prompts and schema; returns the parsed object.
 * Prompts and schema are provided by the caller (prompts- and schema-agnostic).
 */
export const generateStructured = async <T>({
  systemPrompt,
  userPrompt,
  schema,
  model = "gpt4o-mini:rsn",
  temperature = 0.7,
  abortSignal,
}: GenerateStructuredOptions<T>): Promise<T> => {
  const provider = pairFoundryProvider();
  const start = Date.now();

  let raw: unknown;
  try {
    const response = await generateObject({
      model: provider.chatModel(model),
      system: systemPrompt,
      prompt: userPrompt,
      schema,
      temperature,
      abortSignal,
    });
    raw = response.object;
    const ms = Date.now() - start;
    console.error(`[ai] model=${model} ms=${ms}`);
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
