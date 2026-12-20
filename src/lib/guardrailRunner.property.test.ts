import { expect, test } from "bun:test";

import { Effect, Exit } from "effect";
import * as fc from "fast-check";

import { combineGuardrail } from "./guardrailRunner";

const abortError = () => Object.assign(new Error("aborted"), { name: "AbortError" });

type Side = "main" | "guard";

test("combineGuardrail: unsafe always blocks, safe always returns main's result", async () => {
  await fc.assert(
    fc.property(
      fc.constantFrom("ok", "fail"),
      fc.boolean(),
      fc.constantFrom<[Side, Side]>(["main", "guard"], ["guard", "main"]),
      async (mainOutcome, safe, order) => {
        const settle = new Map<Side, () => void>();
        // Aborted while main was still running (closing the scope afterwards is harmless).
        let abortedEarly = false;
        let mainDone = false;

        const main = (signal: AbortSignal) =>
          Effect.callback<string, Error>((resume) => {
            settle.set("main", () => {
              mainDone = true;
              resume(
                mainOutcome === "ok" ? Effect.succeed("main") : Effect.fail(new Error("main"))
              );
            });

            signal.addEventListener("abort", () => {
              abortedEarly ||= !mainDone;
              // Like fetch: an aborted request rejects.
              resume(Effect.fail(abortError()));
            });
          });

        const guard = Effect.callback<{ safe: boolean }>((resume) => {
          settle.set("guard", () => {
            resume(Effect.succeed({ safe }));
          });
        });

        const run = Effect.runPromiseExit(combineGuardrail(main, guard));

        for (const side of order) {
          // oxlint-disable-next-line no-await-in-loop -- let the other fiber react between settles
          await Bun.sleep(0);
          settle.get(side)?.();
        }

        const exit = await run;

        if (!safe) {
          const blocked = Exit.isFailure(exit) && String(exit.cause).includes("GuardrailBlocked");

          expect(blocked).toBe(true);

          if (order[0] === "guard") {
            expect(abortedEarly).toBe(true);
          }

          return;
        }

        expect(abortedEarly).toBe(false);

        if (mainOutcome === "ok") {
          expect(exit).toEqual(Exit.succeed("main"));
        } else {
          expect(Exit.isFailure(exit)).toBe(true);
        }
      }
    )
  );
});
