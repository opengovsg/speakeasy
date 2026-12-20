// Model-based test: random command sequences against the real appMachine, with a fake
// generate call the test settles. Invariants are checked after every command.
import { afterAll, beforeAll, expect, spyOn, test } from "bun:test";

import * as fc from "fast-check";
import { createActor, fromPromise } from "xstate";
import type { Actor } from "xstate";

import { sileo } from "../lib/toast";
import type { GenerateImprovedResponse } from "../lib/types";
import { appMachine, hasDraftText } from "./appMachine";

// Toasts schedule dismissal with window.setTimeout, which doesn't exist here.
let errorToast: ReturnType<typeof spyOn<typeof sileo, "error">>;

beforeAll(() => {
  errorToast = spyOn(sileo, "error").mockImplementation(() => {});
});

afterAll(() => {
  errorToast.mockRestore();
});

interface Pending {
  readonly input: string;
  readonly resolve: (value: GenerateImprovedResponse) => void;
  readonly reject: (error: Error) => void;
}

interface Real {
  readonly actor: Actor<typeof appMachine>;
  readonly pending: Pending[];
}

type Settle = "ok" | "empty" | "garbage" | "abort" | "error";

type Op =
  | { readonly op: "set"; readonly text: string }
  | { readonly op: "analyse" | "back" | "generate" | "leave" | "reset" }
  | { readonly op: "edit"; readonly content: string }
  | { readonly op: "settle"; readonly how: Settle };

const output = (improvedText: string): GenerateImprovedResponse => ({
  achievedGradeLevel: 4,
  changesMade: ["simpler_words"],
  improvedText,
  replacements: [],
});

const named = (name: string) => Object.assign(new Error(name), { name });

const EVENT = {
  analyse: "ANALYSE",
  back: "BACK",
  generate: "GENERATE",
  leave: "LEAVE",
  reset: "RESET",
} as const;

const settle = async (real: Real, how: Settle) => {
  const p = real.pending.shift();

  if (p === undefined) {
    return;
  }

  if (how === "ok") {
    p.resolve(output(`<p>Simple: ${p.input}</p>`));
  } else if (how === "empty") {
    p.resolve(output("<p> </p>"));
  } else if (how === "garbage") {
    // Fails the output schema (achievedGradeLevel must be finite): the unreadable-output path.
    p.resolve({ ...output("<p>Fine.</p>"), achievedGradeLevel: Number.NaN });
  } else {
    p.reject(how === "abort" ? named("AbortError") : new Error("boom"));
  }

  await Bun.sleep(0);
};

const apply = async (real: Real, a: Op) => {
  const { actor } = real;

  if (a.op === "set") {
    actor.send({ text: a.text, type: "SET_TEXT" });
  } else if (a.op === "edit") {
    actor.send({ content: a.content, type: "UPDATE_IMPROVED" });
  } else if (a.op === "settle") {
    await settle(real, a.how);
  } else {
    actor.send({ type: EVENT[a.op] });
  }
};

const checkInvariants = ({ actor }: Real) => {
  const s = actor.getSnapshot();
  const c = s.context;

  if (s.matches("analyzed")) {
    expect(c.metrics, "analysis screen without metrics").not.toBeNull();
    expect(hasDraftText(c.text), "analysis screen with empty draft").toBe(true);
  }

  if (s.matches("generating")) {
    expect(c.submittedText, "generating something other than the draft").toBe(c.text);
  }

  if (s.matches("improved")) {
    expect(hasDraftText(c.improvedVersion), "improved screen is empty").toBe(true);
    expect(c.originalText, "original differs from draft").toBe(c.text);
  }

  if (s.matches("default")) {
    expect(c.metrics, "stale metrics on the draft screen").toBeNull();
  }
};

type Model = Record<string, never>;

class Step implements fc.AsyncCommand<Model, Real> {
  readonly actions: readonly Op[];

  constructor(actions: readonly Op[]) {
    this.actions = actions;
  }

  check() {
    return this.actions.length > 0;
  }

  async run(_model: Model, real: Real) {
    // One action, or a round of two started in the same tick.
    await Promise.all(
      this.actions.map(async (a) => {
        await apply(real, a);
      })
    );
    checkInvariants(real);
  }

  toString() {
    return this.actions.map((a) => JSON.stringify(a)).join(" | ");
  }
}

const texts = [
  "",
  "<p></p>",
  "<p>Pay the fee.</p>",
  "<p>The CPF board will write to you soon.</p>",
];

const op: fc.Arbitrary<Op> = fc.oneof(
  fc.constantFrom(...texts).map((text): Op => ({ op: "set", text })),
  { arbitrary: fc.constant<Op>({ op: "analyse" }), weight: 2 },
  fc.constant<Op>({ op: "back" }),
  { arbitrary: fc.constant<Op>({ op: "generate" }), weight: 2 },
  fc.constant<Op>({ op: "leave" }),
  fc.constant<Op>({ op: "reset" }),
  fc.constant<Op>({ content: "<p>My edit.</p>", op: "edit" }),
  {
    arbitrary: fc
      .constantFrom<Settle>("ok", "empty", "garbage", "abort", "error")
      .map((how): Op => ({ how, op: "settle" })),
    weight: 4,
  }
);

const step = fc.array(op, { maxLength: 2, minLength: 1 }).map((actions) => new Step(actions));

const open = (): Real => {
  const pending: Pending[] = [];

  const actor = createActor(
    appMachine.provide({
      actors: {
        generateImproved: fromPromise<GenerateImprovedResponse, { htmlText: string }>(
          async ({ input }) => {
            const { promise, reject, resolve } = Promise.withResolvers<GenerateImprovedResponse>();

            pending.push({ input: input.htmlText, reject, resolve });

            return await promise;
          }
        ),
      },
    })
  );

  actor.start();

  return { actor, pending };
};

test("appMachine keeps its screen invariants under any event sequence", async () => {
  await fc.assert(
    fc.property(fc.commands([step], { maxCommands: 20 }), async (cmds) => {
      const real = open();

      try {
        await fc.asyncModelRun(() => ({ model: {}, real }), cmds);
      } finally {
        real.actor.stop();
      }
    }),
    { numRuns: 300 }
  );
});
