import { generateStructured } from "./aiGateway.js";
import { buildSystemPrompt, buildUserPrompt } from "./generateImprovedPrompts.js";
import { aiOutputSchema } from "./schema.js";
import type { GenerateImprovedRequest } from "./types.js";

export { buildUserPrompt } from "./generateImprovedPrompts.js";

/**
 * Generate improved text and return the structured object.
 * The client computes achievedGradeLevel from the returned improvedText.
 * Pass abortSignal to allow cancelling when a concurrent guardrail flags the input.
 */
export const getImprovedText = (
  request: GenerateImprovedRequest,
  options?: { abortSignal?: AbortSignal }
) =>
  generateStructured({
    abortSignal: options?.abortSignal,
    schema: aiOutputSchema,
    systemPrompt: buildSystemPrompt(),
    temperature: 0.7,
    userPrompt: buildUserPrompt(request),
  });
