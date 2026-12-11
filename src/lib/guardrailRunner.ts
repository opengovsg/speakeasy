import { Data, Effect, Result } from "effect";

import { getImprovedText } from "./generateImproved";
import type { GenerateImprovedRequest } from "./types";

export class GuardrailBlockedError extends Data.TaggedError("GuardrailBlockedError")<{
  readonly message: string;
}> {}

const blocked = () => new GuardrailBlockedError({ message: "blocked-by-guardrail" });

const isAbortError = (error: unknown): error is Error =>
  error instanceof Error && error.name === "AbortError";

/**
 * Run `main` together with a guardrail verdict.
 *
 * The guardrail and the main effect start together. An unsafe verdict aborts
 * `main` through the signal passed to it. A guardrail failure fails open.
 * An abort from that signal, or an unsafe verdict after `main` succeeds, is
 * `GuardrailBlockedError`.
 */
export const combineGuardrail = <A, E>(
  main: (signal: AbortSignal) => Effect.Effect<A, E>,
  guardrail: Effect.Effect<{ readonly safe: boolean }, unknown>
): Effect.Effect<A, E | GuardrailBlockedError> =>
  Effect.gen(function* runCombined() {
    const controller = new AbortController();

    const guarded = Effect.gen(function* runGuardrail() {
      const verdict = yield* Effect.result(guardrail);

      if (Result.isFailure(verdict)) {
        return { safe: true };
      }

      if (!verdict.success.safe) {
        controller.abort();
      }

      return verdict.success;
    });

    const [mainResult, verdict] = yield* Effect.all(
      [Effect.result(main(controller.signal)), guarded],
      { concurrency: "unbounded" }
    );

    if (!verdict.safe) {
      return yield* blocked();
    }

    if (Result.isFailure(mainResult)) {
      if (isAbortError(mainResult.failure)) {
        return yield* blocked();
      }

      return yield* Effect.fail(mainResult.failure);
    }

    return mainResult.success;
  });

/**
 * Run the main readability improvement call together with a guardrail.
 * See `combineGuardrail` for the abort and fail-open rules.
 */
export const runWithGuardrail = (request: GenerateImprovedRequest, plainText: string) =>
  Effect.gen(function* loadAndRun() {
    // Lazy so unit tests of combineGuardrail do not load env validation.
    const { checkInputWithGuardrail } = yield* Effect.promise(
      async () => await import("./inputGuardrail")
    );

    return yield* combineGuardrail(
      (signal) => getImprovedText(request, { abortSignal: signal }),
      checkInputWithGuardrail(plainText)
    );
  });
