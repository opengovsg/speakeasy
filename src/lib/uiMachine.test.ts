import { describe, expect, test } from "bun:test";

import { createActor } from "xstate";

import { copyMachine, dialogMachine, presenceMachine } from "./uiMachine";

describe("presenceMachine", () => {
  test("opens through entering and closes through exiting", () => {
    const actor = createActor(presenceMachine).start();

    actor.send({ type: "OPEN" });
    expect(actor.getSnapshot().matches("entering")).toBe(true);

    actor.send({ type: "ENTERED" });
    expect(actor.getSnapshot().matches("open")).toBe(true);

    actor.send({ type: "CLOSE" });
    expect(actor.getSnapshot().matches("exiting")).toBe(true);

    actor.send({ type: "EXITED" });
    expect(actor.getSnapshot().matches("closed")).toBe(true);

    actor.stop();
  });

  test("closing while entering skips the open state", () => {
    const actor = createActor(presenceMachine).start();

    actor.send({ type: "OPEN" });
    actor.send({ type: "CLOSE" });

    expect(actor.getSnapshot().matches("exiting")).toBe(true);
    actor.stop();
  });

  test("reopening during exit goes back to entering", () => {
    const actor = createActor(presenceMachine).start();

    actor.send({ type: "OPEN" });
    actor.send({ type: "ENTERED" });
    actor.send({ type: "CLOSE" });
    actor.send({ type: "OPEN" });

    expect(actor.getSnapshot().matches("entering")).toBe(true);
    actor.stop();
  });

  test("ignores events that do not apply", () => {
    const actor = createActor(presenceMachine).start();

    actor.send({ type: "ENTERED" });
    expect(actor.getSnapshot().matches("closed")).toBe(true);

    actor.send({ type: "OPEN" });
    actor.send({ type: "ENTERED" });
    actor.send({ type: "OPEN" });
    expect(actor.getSnapshot().matches("open")).toBe(true);

    actor.send({ type: "CLOSE" });
    actor.send({ type: "ENTERED" });
    expect(actor.getSnapshot().matches("exiting")).toBe(true);

    actor.stop();
  });
});

describe("dialogMachine", () => {
  test("stays unmounted until the first open, then can close and reopen", () => {
    const actor = createActor(dialogMachine).start();

    actor.send({ type: "CLOSE" });
    expect(actor.getSnapshot().matches("unmounted")).toBe(true);

    actor.send({ type: "OPEN" });
    expect(actor.getSnapshot().matches("open")).toBe(true);

    actor.send({ type: "CLOSE" });
    expect(actor.getSnapshot().matches("closed")).toBe(true);

    actor.send({ type: "OPEN" });
    expect(actor.getSnapshot().matches("open")).toBe(true);

    actor.stop();
  });
});

describe("copyMachine", () => {
  test("copy then clear", () => {
    const actor = createActor(copyMachine).start();

    actor.send({ type: "COPY" });
    expect(actor.getSnapshot().matches("copied")).toBe(true);

    actor.send({ type: "CLEAR" });
    expect(actor.getSnapshot().matches("idle")).toBe(true);

    actor.send({ type: "CLEAR" });
    expect(actor.getSnapshot().matches("idle")).toBe(true);

    actor.stop();
  });

  test("copy while already copied does not restart the state", () => {
    const actor = createActor(copyMachine).start();

    actor.send({ type: "COPY" });
    const copied = actor.getSnapshot();
    actor.send({ type: "COPY" });

    expect(actor.getSnapshot()).toBe(copied);
    actor.stop();
  });
});
