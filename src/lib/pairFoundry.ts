import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, Output } from "ai";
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
    apiKey: env.pairFoundry.apiKey,
    baseURL: "https://engine.pair.gov.sg/",
    name: "pair-foundry",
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

  let raw: unknown;

  try {
    const response = await generateText({
      abortSignal,
      model: provider.chatModel(model),
      output: Output.object({ schema }),
      prompt: userPrompt,
      system: systemPrompt,
      temperature,
    });

    raw = response.output;
  } catch (error) {
    // Preserve AbortError so upstream guardrail logic can detect and handle it
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }

    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Failed to generate structured response: ${errorMessage}`, { cause: error });
  }

  if (raw === null) {
    throw new Error(
      "Model response could not be parsed. The model may have refused to respond or the response format was invalid."
    );
  }

  const parsed = schema.safeParse(raw);

  if (!parsed.success) {
    console.error(
      "Schema validation failed:",
      JSON.stringify(z.treeifyError(parsed.error), null, 2)
    );
    throw new Error(
      "Model response could not be parsed. The model may have refused to respond or the response format was invalid."
    );
  }

  return parsed.data;
};
