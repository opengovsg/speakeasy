import { getImprovedText } from "./generateImproved.js";
import { checkInputWithGuardrail } from "./inputGuardrail.js";
import type { GenerateImprovedRequest } from "./types.js";

export class GuardrailBlockedError extends Error {
  constructor(message = "blocked-by-guardrail") {
    super(message);
    this.name = "GuardrailBlockedError";
  }
}

/**
 * Run the main readability improvement call together with a guardrail:
 *
 * - Starts the guardrail classifier and the main LLM call in parallel.
 * - If the guardrail decides the input is unsafe while the main call is running,
 *   it aborts the main call via AbortController.
 * - If the main call finishes first but the guardrail later flags the input,
 *   the result is discarded and a GuardrailBlockedError is thrown.
 *
 * This keeps the route handler simple and centralises the abort/error semantics.
 */
export const runWithGuardrail = async (
  request: GenerateImprovedRequest,
  plainText: string
): Promise<Awaited<ReturnType<typeof getImprovedText>>> => {
  // AbortController lets the guardrail cancel the ongoing LLM call when it flags unsafe.
  const controller = new AbortController();

  // Kick off guardrail in parallel. If it flags unsafe, abort the main request.
  const guardrailPromise = checkInputWithGuardrail(plainText)
    .then((guard) => {
      if (!guard.safe) {
        controller.abort();
      }

      return guard;
    })
    // If the guardrail itself fails, we "fail open" and treat it as safe.
    .catch(() => ({ safe: true }));

  let result: Awaited<ReturnType<typeof getImprovedText>>;

  try {
    // Main LLM call receives the abortSignal so it can be cancelled mid-flight.
    result = await getImprovedText(request, { abortSignal: controller.signal });
  } catch (error) {
    // Normalise AbortError into a GuardrailBlockedError so callers handle one error type.
    const isAbort = error instanceof Error && error.name === "AbortError";

    if (isAbort) {
      throw new GuardrailBlockedError();
    }

    throw error;
  }

  // Wait for the guardrail outcome. If it flags unsafe after the fact, discard the result.
  const guardrailResult = await guardrailPromise;

  if (!guardrailResult.safe) {
    throw new GuardrailBlockedError();
  }

  return result;
};
