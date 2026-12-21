import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";

import { createActor, fromPromise, waitFor } from "xstate";

import { sileo } from "../lib/toast";
import type { GenerateImprovedResponse } from "../lib/types";
import { appMachine } from "./appMachine";
import { appMachineConfig } from "./appMachineConfig";
import { hasDraftText } from "./appMachineHelpers";
import {
  analyse,
  back,
  editImproved,
  generate,
  hydrate,
  initialAppScreen,
  leave,
  reset,
  setDraft,
  settle,
} from "./appScreenProtocol";
import type { AppScreenState, Draft, GenerateResult, HydrateView } from "./appScreenProtocol";

const DRAFT = "<p>Citizens must submit the form before the office closes today.</p>";
const EMPTY = "<p></p>";

const draftOf = (text: string): Draft => (hasDraftText(text) ? "present" : "empty");

interface Pending {
  readonly reject: (error: Error) => void;
  readonly resolve: (value: GenerateImprovedResponse) => void;
}

const output = (improvedText: string): GenerateImprovedResponse => ({
  achievedGradeLevel: 4,
  changesMade: ["simpler_words"],
  improvedText,
  replacements: [],
});

const named = (name: string) => Object.assign(new Error(name), { name });

const open = () => {
  const pending: Pending[] = [];

  const actor = createActor(
    appMachine.provide({
      actors: {
        generateImproved: fromPromise<GenerateImprovedResponse, { htmlText: string }>(async () => {
          const { promise, reject, resolve } = Promise.withResolvers<GenerateImprovedResponse>();

          pending.push({ reject, resolve });

          return await promise;
        }),
      },
    })
  );

  actor.start();

  return { actor, pending };
};

const screenOfActor = (actor: ReturnType<typeof open>["actor"]) => {
  const snapshot = actor.getSnapshot();

  if (snapshot.matches("generating")) {
    return "generating" as const;
  }

  if (snapshot.matches("improved")) {
    return "improved" as const;
  }

  if (snapshot.matches("analyzed")) {
    return "analyzed" as const;
  }

  return "default" as const;
};

const expectAligned = (actor: ReturnType<typeof open>["actor"], protocol: AppScreenState) => {
  const snapshot = actor.getSnapshot();

  expect(screenOfActor(actor)).toBe(protocol.screen);
  expect(draftOf(snapshot.context.text)).toBe(protocol.draft);

  if (protocol.screen === "default" || protocol.screen === "analyzed") {
    expect(snapshot.context.metrics !== null).toBe(protocol.metrics);
  }

  if (protocol.screen === "generating") {
    expect(draftOf(snapshot.context.submittedText)).toBe("present");
    expect(protocol.pending).toBe(true);
  }

  if (protocol.screen === "improved") {
    expect(protocol.improved).toBe(true);
  }
};

type Op =
  | { readonly kind: "set"; readonly text: string }
  | { readonly kind: "analyse" }
  | { readonly kind: "back" }
  | { readonly kind: "generate" }
  | { readonly kind: "leave" }
  | { readonly kind: "reset" }
  | { readonly kind: "edit" }
  | { readonly kind: "hydrate"; readonly text: string; readonly view: HydrateView }
  | { readonly kind: "settle"; readonly result: GenerateResult };

const OPS: readonly Op[] = [
  { kind: "set", text: DRAFT },
  { kind: "set", text: EMPTY },
  { kind: "analyse" },
  { kind: "back" },
  { kind: "generate" },
  { kind: "leave" },
  { kind: "reset" },
  { kind: "edit" },
  { kind: "hydrate", text: DRAFT, view: "default" },
  { kind: "hydrate", text: EMPTY, view: "analyzed" },
  { kind: "hydrate", text: DRAFT, view: "analyzed" },
  { kind: "hydrate", text: DRAFT, view: "improved" },
  { kind: "settle", result: "ok" },
  { kind: "settle", result: "empty" },
  { kind: "settle", result: "unreadable" },
  { kind: "settle", result: "abort" },
  { kind: "settle", result: "error" },
];

const applyProtocol = (state: AppScreenState, op: Op): AppScreenState => {
  if (op.kind === "set") {
    return setDraft(state, draftOf(op.text));
  }

  if (op.kind === "analyse") {
    return analyse(state);
  }

  if (op.kind === "back") {
    return back(state);
  }

  if (op.kind === "generate") {
    return generate(state);
  }

  if (op.kind === "leave") {
    return leave(state);
  }

  if (op.kind === "reset") {
    return reset(state);
  }

  if (op.kind === "edit") {
    return editImproved(state);
  }

  if (op.kind === "hydrate") {
    return hydrate(state, { draft: draftOf(op.text), view: op.view });
  }

  return settle(state, op.result);
};

const applyActor = async (real: ReturnType<typeof open>, op: Op) => {
  const { actor, pending } = real;

  if (op.kind === "set") {
    actor.send({ text: op.text, type: "SET_TEXT" });

    return;
  }

  if (op.kind === "edit") {
    actor.send({ content: "<p>Edited.</p>", type: "UPDATE_IMPROVED" });

    return;
  }

  if (op.kind === "hydrate") {
    actor.send({ seed: { text: op.text, viewStep: op.view }, type: "HYDRATE" });

    return;
  }

  if (op.kind === "settle") {
    const next = pending.shift();

    if (next === undefined) {
      return;
    }

    if (op.result === "ok") {
      next.resolve(output("<p>Simple.</p>"));
    } else if (op.result === "empty") {
      next.resolve(output(EMPTY));
    } else if (op.result === "unreadable") {
      next.resolve({ ...output("<p>Fine.</p>"), achievedGradeLevel: Number.NaN });
    } else {
      next.reject(op.result === "abort" ? named("AbortError") : new Error("boom"));
    }

    await waitFor(actor, (snapshot) => !snapshot.matches("generating"), { timeout: 1000 });

    return;
  }

  const event = {
    analyse: "ANALYSE",
    back: "BACK",
    generate: "GENERATE",
    leave: "LEAVE",
    reset: "RESET",
  } as const;

  actor.send({ type: event[op.kind] });
};

const replay = async (path: readonly Op[]) => {
  const real = open();
  let protocol = initialAppScreen();

  for (const op of path) {
    // oxlint-disable-next-line no-await-in-loop -- each step depends on the actor state the previous step left
    await applyActor(real, op);
    protocol = applyProtocol(protocol, op);
  }

  expectAligned(real.actor, protocol);

  return { protocol, real };
};

let errorToast: ReturnType<typeof spyOn<typeof sileo, "error">>;

beforeAll(() => {
  errorToast = spyOn(sileo, "error").mockImplementation(() => {});
});

afterAll(() => {
  errorToast.mockRestore();
});

describe("appScreenProtocol matches appMachine", () => {
  test("every event from every reachable screen stays aligned", async () => {
    const seen = new Set<string>();
    const queue: Op[][] = [[]];

    while (queue.length > 0) {
      const path = queue.shift();

      if (path === undefined) {
        break;
      }

      // oxlint-disable-next-line no-await-in-loop -- the search records each screen before it expands the next path
      const { protocol, real } = await replay(path);
      const key = JSON.stringify(protocol);

      real.actor.stop();

      if (seen.has(key)) {
        continue;
      }

      seen.add(key);

      for (const op of OPS) {
        queue.push([...path, op]);
      }
    }

    expect(seen.size).toBeGreaterThan(4);
  });

  test("screen targets are the protocol's next screen", () => {
    const editor = initialAppScreen();
    const analyzed = analyse(setDraft(editor, "present"));
    const generating = generate(analyzed);

    expect(appMachineConfig.states.default.on.ANALYSE.target).toBe(analyse(analyzed).screen);
    expect(appMachineConfig.states.analyzed.on.BACK.target).toBe(back(analyzed).screen);
    expect(appMachineConfig.states.analyzed.on.GENERATE.target).toBe(generate(analyzed).screen);
    const [emptyText] = appMachineConfig.states.analyzed.on.SET_TEXT;
    const committed = appMachineConfig.states.generating.invoke.onDone.at(2);

    expect(emptyText?.target).toBe(setDraft(analyzed, "empty").screen);
    expect(appMachineConfig.states.generating.on.LEAVE.target).toBe(leave(generating).screen);
    expect(committed?.target).toBe(settle(generating, "ok").screen);
    expect(appMachineConfig.on.RESET.target).toBe(`.${reset(editor).screen}`);
  });
});
