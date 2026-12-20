import { describe, expect, test } from "bun:test";

import { createActor } from "xstate";

import { appMachine } from "./appMachine";
import { hasDraftText } from "./appMachineHelpers";
import {
  analyse,
  back,
  generate,
  hydrate,
  initialAppScreen,
  leave,
  reset,
  setDraft,
} from "./appScreenProtocol";
import type { AppScreenState, Draft } from "./appScreenProtocol";

const DRAFT = "<p>Citizens must submit the form before the office closes today.</p>";

const draftOf = (text: string): Draft => (hasDraftText(text) ? "present" : "empty");

const screenOfActor = (actor: ReturnType<typeof createActor<typeof appMachine>>) => {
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

const expectAligned = (
  actor: ReturnType<typeof createActor<typeof appMachine>>,
  protocol: AppScreenState
) => {
  const snapshot = actor.getSnapshot();

  expect(screenOfActor(actor)).toBe(protocol.screen);
  expect(draftOf(snapshot.context.text)).toBe(protocol.draft);
  expect(snapshot.context.metrics !== null).toBe(protocol.metrics);
};

describe("appScreenProtocol matches appMachine", () => {
  test("set, analyse, back, generate, and leave stay aligned with the XState machine", () => {
    const actor = createActor(appMachine).start();
    let protocol = initialAppScreen();

    actor.send({ text: DRAFT, type: "SET_TEXT" });
    protocol = setDraft(protocol, "present");
    expectAligned(actor, protocol);

    actor.send({ type: "ANALYSE" });
    protocol = analyse(protocol);
    expectAligned(actor, protocol);

    actor.send({ type: "BACK" });
    protocol = back(protocol);
    expectAligned(actor, protocol);

    actor.send({ type: "ANALYSE" });
    protocol = analyse(protocol);
    actor.send({ type: "GENERATE" });
    protocol = generate(protocol);
    expect(screenOfActor(actor)).toBe(protocol.screen);

    actor.send({ type: "LEAVE" });
    protocol = leave(protocol);
    expectAligned(actor, protocol);

    actor.send({ type: "RESET" });
    protocol = reset(protocol);
    expectAligned(actor, protocol);

    actor.stop();
  });

  test("hydrating empty analysis stays on the editor in both models", () => {
    const actor = createActor(appMachine).start();
    actor.send({ seed: { text: "", viewStep: "analyzed" }, type: "HYDRATE" });
    const protocol = hydrate(initialAppScreen(), { draft: "empty", view: "analyzed" });

    expectAligned(actor, protocol);
    actor.stop();
  });
});
