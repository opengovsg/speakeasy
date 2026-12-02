import { describe, expect, test } from "bun:test";

import { stepCopy, stepDialog, stepPresence } from "./uiMachine";

describe("stepPresence", () => {
  test("opens through entering and closes through exiting", () => {
    let state = stepPresence("closed", "open");

    expect(state).toBe("entering");
    state = stepPresence(state, "entered");
    expect(state).toBe("open");
    state = stepPresence(state, "close");
    expect(state).toBe("exiting");
    state = stepPresence(state, "exited");
    expect(state).toBe("closed");
  });

  test("reopening during exit goes back to entering", () => {
    expect(stepPresence("exiting", "open")).toBe("entering");
  });

  test("ignores events that do not apply", () => {
    expect(stepPresence("closed", "entered")).toBe("closed");
    expect(stepPresence("open", "open")).toBe("open");
    expect(stepPresence("exiting", "entered")).toBe("exiting");
  });
});

describe("stepDialog", () => {
  test("stays unmounted until the first open, then can close and reopen", () => {
    let state = stepDialog("unmounted", "close");

    expect(state).toBe("unmounted");
    state = stepDialog(state, "open");
    expect(state).toBe("open");
    state = stepDialog(state, "close");
    expect(state).toBe("closed");
    state = stepDialog(state, "open");
    expect(state).toBe("open");
  });
});

describe("stepCopy", () => {
  test("copy then clear", () => {
    expect(stepCopy(stepCopy("idle", "copy"), "clear")).toBe("idle");
    expect(stepCopy("idle", "clear")).toBe("idle");
  });
});
