import { describe, expect, test } from "bun:test";

import {
  actorAcceptsEvents,
  remountActor,
  startActorPhase,
  stopActorPhase,
} from "./actorLifecycle";

describe("actorLifecycle", () => {
  test("a started actor accepts events", () => {
    expect(actorAcceptsEvents(startActorPhase())).toBe(true);
  });

  test("a stopped actor rejects events", () => {
    expect(stopActorPhase()).toBe("stopped");
    expect(actorAcceptsEvents(stopActorPhase())).toBe(false);
  });

  test("StrictMode remount leaves the actor able to accept events", () => {
    expect(remountActor(stopActorPhase())).toBe("active");
    expect(actorAcceptsEvents(remountActor(stopActorPhase()))).toBe(true);
  });
});
