import { describe, expect, test } from "bun:test";

import { Cause, Data, Effect, Exit } from "effect";

import { combineGuardrail, GuardrailBlockedError } from "./guardrailRunner";

class ClassifierDown extends Data.TaggedError("ClassifierDown")<{
  readonly message: string;
}> {}

const abortError = () => {
  const error = new Error("aborted");
  error.name = "AbortError";

  return error;
};

const slowMain = (ms: number) => (signal: AbortSignal) =>
  Effect.callback<string, Error>((resume) => {
    const timer = setTimeout(resume, ms, Effect.succeed("improved"));

    const fail = () => {
      clearTimeout(timer);
      resume(Effect.fail(abortError()));
    };

    if (signal.aborted) {
      fail();

      return Effect.void;
    }

    signal.addEventListener("abort", fail, { once: true });

    return Effect.sync(() => {
      clearTimeout(timer);
      signal.removeEventListener("abort", fail);
    });
  });

describe("combineGuardrail", () => {
  test("discards a finished rewrite when the guardrail later says unsafe", async () => {
    const program = combineGuardrail(
      slowMain(5),
      Effect.sleep("30 millis").pipe(Effect.as({ safe: false }))
    );

    const exit = await Effect.runPromiseExit(program);

    expect(Exit.isFailure(exit)).toBe(true);

    if (Exit.isFailure(exit)) {
      expect(Cause.squash(exit.cause)).toBeInstanceOf(GuardrailBlockedError);
    }
  });

  test("aborts the main call when the guardrail flags the input first", async () => {
    let sawAbort = false;

    const program = combineGuardrail(
      (signal) => {
        signal.addEventListener("abort", () => {
          sawAbort = true;
        });

        return slowMain(200)(signal);
      },
      Effect.sync(() => ({ safe: false }))
    );

    const started = Date.now();
    const exit = await Effect.runPromiseExit(program);

    expect(sawAbort).toBe(true);
    expect(Date.now() - started).toBeLessThan(100);
    expect(Exit.isFailure(exit)).toBe(true);
  });

  test("fails open when a guardrail error is recovered before combining", async () => {
    const program = combineGuardrail(
      () => Effect.succeed("improved"),
      Effect.fail(new ClassifierDown({ message: "classifier down" })).pipe(
        Effect.orElseSucceed(() => ({ safe: true }))
      )
    );

    expect(await Effect.runPromise(program)).toBe("improved");
  });

  test("does not treat a safe rewrite abort as a guardrail block", async () => {
    const program = combineGuardrail(
      () => Effect.fail(abortError()),
      Effect.succeed({ safe: true })
    );

    const exit = await Effect.runPromiseExit(program);

    expect(Exit.isFailure(exit)).toBe(true);

    if (Exit.isFailure(exit)) {
      const error = Cause.squash(exit.cause);

      expect(error).not.toBeInstanceOf(GuardrailBlockedError);
      expect(error).toMatchObject({ name: "AbortError" });
    }
  });
});
