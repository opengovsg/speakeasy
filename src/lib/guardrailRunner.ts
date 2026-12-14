import { Data, Effect, Exit, Result, Scope } from "effect";

import { getImprovedText } from "./generateImproved.js";
import { checkInputWithGuardrail } from "./inputGuardrail.js";
import type { GenerateImprovedRequest } from "./types.js";

export class GuardrailBlockedError extends Data.TaggedError("GuardrailBlockedError")<{
  readonly message: string;
}> {}

const blocked = () => new GuardrailBlockedError({ message: "blocked-by-guardrail" });

const isAbortError = (error: unknown): error is Error =>
  error instanceof Error && error.name === "AbortError";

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
    })
  );

export const runWithGuardrail = (request: GenerateImprovedRequest, plainText: string) =>
  combineGuardrail(
    (signal) => getImprovedText(request, { abortSignal: signal }),
    checkInputWithGuardrail(plainText).pipe(Effect.orElseSucceed(() => ({ safe: true })))
  );
