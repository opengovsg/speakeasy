import { describe, expect, test } from "bun:test";

import { combineGuardrailOutcome } from "./guardrailOutcome";

describe("combineGuardrailOutcome", () => {
  test("stays pending while either side is still running", () => {
    expect(combineGuardrailOutcome("pending", "pending")).toBe("pending");
    expect(combineGuardrailOutcome("ok", "pending")).toBe("pending");
    expect(combineGuardrailOutcome("pending", "safe")).toBe("pending");
  });

  test("blocks when the guardrail is unsafe, even if the rewrite already finished", () => {
    expect(combineGuardrailOutcome("ok", "unsafe")).toBe("blocked");
    expect(combineGuardrailOutcome("pending", "unsafe")).toBe("blocked");
    expect(combineGuardrailOutcome("abort", "unsafe")).toBe("blocked");
  });

  test("keeps a safe rewrite abort as an abort", () => {
    expect(combineGuardrailOutcome("abort", "safe")).toBe("aborted");
  });

  test("allows a finished rewrite only when the guardrail is safe", () => {
    expect(combineGuardrailOutcome("ok", "safe")).toBe("allowed");
  });

  test("fails a rewrite error when the guardrail is safe", () => {
    expect(combineGuardrailOutcome("error", "safe")).toBe("failed");
  });
});
