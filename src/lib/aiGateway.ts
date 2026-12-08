import {
  createGateway,
  extractJsonMiddleware,
  generateText,
  Output,
  wrapLanguageModel,
} from "ai";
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

const gatewayLanguageModel = (modelId: string) =>
  wrapLanguageModel({
    middleware: extractJsonMiddleware(),
    model: gateway(modelId),
  });

/**
 * Call Vercel AI Gateway with the given prompts and schema; returns the parsed object.
 * Prompts and schema are provided by the caller (prompts- and schema-agnostic).
 */
export const generateStructured = async <T>({
  systemPrompt,
  userPrompt,
  schema,
  model = "openai/gpt-6-luna",
  temperature = 0.7,
  abortSignal,
}: GenerateStructuredOptions<T>): Promise<T> => {
  let raw: unknown;

  try {
    const response = await generateText({
      abortSignal,
      instructions: systemPrompt,
      model: gatewayLanguageModel(model),
      output: Output.object({ schema }),
      prompt: userPrompt,
      providerOptions: {
        gateway: { has: ["structured-output"] },
        // Luna defaults to medium reasoning. none keeps temperature and skips the think step.
        openai: { reasoningEffort: "none", reasoningSummary: null },
      },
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
