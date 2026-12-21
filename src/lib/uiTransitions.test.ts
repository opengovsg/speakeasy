import { describe, expect, test } from "bun:test";

import { createActor } from "xstate";

import { copyMachine, dialogMachine, presenceMachine } from "./uiMachine";
import {
  COPY_INITIAL,
  DIALOG_INITIAL,
  PRESENCE_INITIAL,
  nextCopy,
  nextDialog,
  nextPresence,
} from "./uiTransitions";
import type {
  CopyEvent,
  CopyState,
  DialogEvent,
  DialogState,
  PresenceEvent,
  PresenceState,
} from "./uiTransitions";

const PRESENCE_STATES: PresenceState[] = ["closed", "entering", "open", "exiting"];
const PRESENCE_EVENTS: PresenceEvent[] = ["OPEN", "CLOSE", "ENTERED", "EXITED"];
const DIALOG_STATES: DialogState[] = ["unmounted", "closed", "open"];
const DIALOG_EVENTS: DialogEvent[] = ["OPEN", "CLOSE"];
const COPY_STATES: CopyState[] = ["idle", "copied"];
const COPY_EVENTS: CopyEvent[] = ["COPY", "CLEAR"];

const drivePresence = (target: PresenceState) => {
  const actor = createActor(presenceMachine).start();

  if (target === "closed") {
    return actor;
  }

  actor.send({ type: "OPEN" });

  if (target === "entering") {
    return actor;
  }

  actor.send({ type: "ENTERED" });

  if (target === "open") {
    return actor;
  }

  actor.send({ type: "CLOSE" });

  return actor;
};

describe("uiTransitions", () => {
  test("presence transitions match the XState machine for every state and event", () => {
    for (const state of PRESENCE_STATES) {
      for (const event of PRESENCE_EVENTS) {
        const actor = drivePresence(state);
        actor.send({ type: event });

        expect(actor.getSnapshot().value).toBe(nextPresence(state, event));
        actor.stop();
      }
    }
  });

  test("dialog transitions match the XState machine for every state and event", () => {
    for (const state of DIALOG_STATES) {
      for (const event of DIALOG_EVENTS) {
        const actor = createActor(dialogMachine).start();

        if (state !== "unmounted") {
          actor.send({ type: "OPEN" });
        }

        if (state === "closed") {
          actor.send({ type: "CLOSE" });
        }

        actor.send({ type: event });

        expect(actor.getSnapshot().value).toBe(nextDialog(state, event));
        actor.stop();
      }
    }
  });

  test("copy transitions match the XState machine for every state and event", () => {
    for (const state of COPY_STATES) {
      for (const event of COPY_EVENTS) {
        const actor = createActor(copyMachine).start();

        if (state === "copied") {
          actor.send({ type: "COPY" });
        }

        actor.send({ type: event });

        expect(actor.getSnapshot().value).toBe(nextCopy(state, event));
        actor.stop();
      }
    }
  });

  test("initial states match the machines", () => {
    expect(createActor(presenceMachine).start().getSnapshot().value).toBe(PRESENCE_INITIAL);
    expect(createActor(dialogMachine).start().getSnapshot().value).toBe(DIALOG_INITIAL);
    expect(createActor(copyMachine).start().getSnapshot().value).toBe(COPY_INITIAL);
  });
});
