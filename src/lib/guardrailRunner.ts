import { Data, Effect, Exit, Result, Scope } from "effect";

import { getImprovedText } from "./generateImproved.js";
import { combineGuardrailOutcome } from "./guardrailOutcome.js";
import { checkInputWithGuardrail } from "./inputGuardrail.js";
import type { GenerateImprovedRequest } from "./types.js";

export class GuardrailBlockedError extends Data.TaggedError("GuardrailBlockedError")<{
  readonly message: string;
}> {}

const blocked = () => new GuardrailBlockedError({ message: "blocked-by-guardrail" });

export const rewriteStatusOf = (
  mainResult: Result.Result<unknown, unknown>
): "ok" | "abort" | "error" => {
  if (!Result.isFailure(mainResult)) {
    return "ok";
  }

  if (mainResult.failure instanceof Error && mainResult.failure.name === "AbortError") {
    return "abort";
  }

  return "error";
};

export const combineGuardrail = <A, E>(
  main: (signal: AbortSignal) => Effect.Effect<A, E>,
  guardrail: Effect.Effect<{ readonly safe: boolean }>
): Effect.Effect<A, E | GuardrailBlockedError> =>
  Effect.scoped(
    Effect.gen(function* runCombined() {
      const child = yield* Scope.make();

      yield* Effect.addFinalizer(() => Scope.close(child, Exit.void));

      const signal = yield* Scope.provide(child)(Effect.abortSignal);

      const guarded = Effect.gen(function* runGuardrail() {
        const verdict = yield* guardrail;

        if (!verdict.safe) {
          yield* Scope.close(child, Exit.void);
        }

        return verdict;
      });

      const [mainResult, verdict] = yield* Effect.all([Effect.result(main(signal)), guarded], {
        concurrency: "unbounded",
      });

      const rewrite = rewriteStatusOf(mainResult);
      const outcome = combineGuardrailOutcome(rewrite, verdict.safe ? "safe" : "unsafe");

      if (outcome === "blocked") {
        return yield* blocked();
      }

      if (Result.isFailure(mainResult)) {
        return yield* Effect.fail(mainResult.failure);
      }

      return mainResult.success;
    })
  );

export const runWithGuardrail = (request: GenerateImprovedRequest, plainText: string) =>
  combineGuardrail(
    (signal) => getImprovedText(request, { abortSignal: signal }),
    checkInputWithGuardrail(plainText).pipe(Effect.orElseSucceed(() => ({ safe: true })))
  );
