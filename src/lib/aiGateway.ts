import { createGateway, generateText, Output } from "ai";
import { Data, Effect, Schema } from "effect";

import { getEnv } from "./env.js";
import { toAiSchema } from "./schema.js";

export class ModelOutputError extends Data.TaggedError("ModelOutputError")<{
  readonly cause?: unknown;
  readonly message: string;
}> {}

const UNREADABLE_MODEL_OUTPUT =
  "Model response could not be parsed. The model may have refused to respond or the response format was invalid.";

export interface GenerateStructuredOptions<A, I> {
  systemPrompt: string;
  userPrompt: string;
  schema: Schema.Codec<A, I>;
  model?: string;
  temperature?: number;
  abortSignal?: AbortSignal;
}

const gateway = () => createGateway({ apiKey: getEnv().aiGateway.apiKey });

const isAbortError = (error: unknown): error is Error =>
  error instanceof Error && error.name === "AbortError";

/**
 * Call Vercel AI Gateway with the given prompts and schema; returns the parsed object.
 * Prompts and schema are provided by the caller (prompts- and schema-agnostic).
 */
export const generateStructured = <A, I>({
  systemPrompt,
  userPrompt,
  schema,
  model = "openai/gpt-6-luna",
  temperature = 0.7,
  abortSignal,
}: GenerateStructuredOptions<A, I>): Effect.Effect<A, ModelOutputError> =>
  Effect.gen(function* requestStructured() {
    const raw = yield* Effect.tryPromise({
      catch: (error) => {
        if (isAbortError(error)) {
          const aborted = new ModelOutputError({ cause: error, message: error.message });
          aborted.name = "AbortError";

          return aborted;
        }

        const errorMessage = error instanceof Error ? error.message : "Unknown error";

        return new ModelOutputError({
          cause: error,
          message: `Failed to generate structured response: ${errorMessage}`,
        });
      },
      try: async () => {
        const response = await generateText({
          abortSignal,
          model: gateway()(model),
          output: Output.object({ schema: toAiSchema(schema) }),
          prompt: userPrompt,
          providerOptions: {
            // Luna defaults to medium reasoning. none keeps temperature and skips the think step.
            openai: { reasoningEffort: "none" },
          },
          instructions: systemPrompt,
          temperature,
        });

        return response.output;
      },
    });

    if (raw === null) {
      return yield* new ModelOutputError({ message: UNREADABLE_MODEL_OUTPUT });
    }

    return yield* Schema.decodeUnknownEffect(schema)(raw).pipe(
      Effect.mapError((error) => {
        console.error("Schema validation failed:", error.message);

        return new ModelOutputError({ cause: error, message: UNREADABLE_MODEL_OUTPUT });
      })
    );
  });
