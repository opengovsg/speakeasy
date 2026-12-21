import { describe, expect, test } from "bun:test";

import { assessTlaRun, findTlaModels } from "./check-tla";

const passingOutput = `
Model checking completed. No error has been found.
12 states generated, 4 distinct states found, 0 states left on queue.
`;

describe("assessTlaRun", () => {
  test("accepts a finished search with distinct states", () => {
    expect(assessTlaRun("src/lib/uiMachine.tla.ts", 0, passingOutput)).toEqual([]);
  });

  test("rejects a nonzero exit", () => {
    expect(assessTlaRun("model.tla.ts", 12, passingOutput)).toContain(
      "model.tla.ts: tla exited 12"
    );
  });

  test("rejects a missing success line", () => {
    expect(assessTlaRun("model.tla.ts", 0, "4 distinct states found")).toContain(
      "model.tla.ts: missing success line"
    );
  });

  test("rejects skipped exports", () => {
    expect(
      assessTlaRun(
        "model.tla.ts",
        0,
        `${passingOutput}\ntla-ts calls no takeUntyped: its parameter value is any`
      )
    ).toContain("model.tla.ts: skipped an export");
  });

  test("rejects incomplete export coverage", () => {
    expect(
      assessTlaRun(
        "model.tla.ts",
        0,
        `${passingOutput}\ntla-ts checks 1 of the 3 functions that mixed.ts exports`
      )
    ).toContain("model.tla.ts: incomplete export coverage");
  });

  test("rejects a vacuous search", () => {
    expect(
      assessTlaRun(
        "model.tla.ts",
        0,
        "Model checking completed. No error has been found.\n1 states generated, 0 distinct states found, 0 states left on queue."
      )
    ).toContain("model.tla.ts: 0 distinct states");
  });

  test("rejects a run that never reports a distinct state count", () => {
    expect(
      assessTlaRun("model.tla.ts", 0, "Model checking completed. No error has been found.")
    ).toContain("model.tla.ts: missing distinct state count");
  });
});

describe("findTlaModels", () => {
  test("finds the checked-in models and ignores node_modules", () => {
    const models = findTlaModels(process.cwd());

    expect(models).toContain("src/lib/uiMachine.tla.ts");
    expect(models).toContain("src/stores/appMachine.tla.ts");
    expect(models).toContain("src/lib/guardrailRunner.tla.ts");
    expect(models).toContain("api/generateImproved.tla.ts");
    expect(models).not.toContain("src/hooks/useActor.tla.ts");
    expect(models.every((model) => !model.includes("node_modules"))).toBe(true);
  });
});
