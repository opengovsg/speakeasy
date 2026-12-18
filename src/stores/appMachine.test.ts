import { describe, expect, test } from "bun:test";

import { createActor, fromPromise, waitFor } from "xstate";
import type { Actor, SnapshotFrom } from "xstate";

import type { GenerateImprovedResponse } from "../lib/types";
import { appMachine, screenOf } from "./appMachine";

const DRAFT = "<p>Citizens must submit the form before the office closes today.</p>";

const improvedPayload = (
  improvedText: string,
  changesMade: GenerateImprovedResponse["changesMade"] = ["simpler_words"]
): GenerateImprovedResponse => ({
  achievedGradeLevel: 4,
  changesMade,
  improvedText,
  replacements: [{ original: "submit", replacement: "send", type: "jargon" }],
});

const start = () => {
  const actor = createActor(appMachine);
  actor.start();

  return actor;
};

const toAnalyzed = (actor: Actor<typeof appMachine>) => {
  actor.send({ text: DRAFT, type: "SET_TEXT" });
  actor.send({ type: "ANALYSE" });
};

describe("appMachine", () => {
  test("analyse moves a non-empty draft to the analysis screen and records metrics", () => {
    const actor = start();
    toAnalyzed(actor);
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("analyzed")).toBe(true);
    expect(screenOf(snapshot)).toBe("analyzed");
    expect(snapshot.context.metrics).not.toBeNull();
    expect(snapshot.context.text).toBe(DRAFT);
  });

  test("hydrating the analysis screen without metrics computes them", () => {
    const actor = start();

    actor.send({ seed: { text: DRAFT, viewStep: "analyzed" }, type: "HYDRATE" });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("analyzed")).toBe(true);
    expect(snapshot.context.metrics).not.toBeNull();
    expect(snapshot.context.text).toBe(DRAFT);
  });

  test("going back from analysis drops metrics so a later empty draft cannot keep them", () => {
    const actor = start();
    toAnalyzed(actor);

    actor.send({ type: "BACK" });
    actor.send({ text: "<p></p>", type: "SET_TEXT" });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("default")).toBe(true);
    expect(snapshot.context.metrics).toBeNull();
    expect(snapshot.context.detectedAcronyms).toEqual([]);
  });

  test("hydrating analysis with empty text stays on the editor", () => {
    const actor = start();

    actor.send({ seed: { text: "", viewStep: "analyzed" }, type: "HYDRATE" });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("default")).toBe(true);
    expect(snapshot.context.metrics).toBeNull();
  });

  test("clearing the draft on the analysis screen returns to the editor and drops metrics", () => {
    const actor = start();
    toAnalyzed(actor);

    expect(actor.getSnapshot().matches("analyzed")).toBe(true);

    actor.send({ text: "<p></p>", type: "SET_TEXT" });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("default")).toBe(true);
    expect(snapshot.context.metrics).toBeNull();
    expect(snapshot.context.detectedAcronyms).toEqual([]);
  });

  test("generate commits the submitted draft, not a later edit, and dedupes change types", async () => {
    let submitted = "";
    const pending = Promise.withResolvers<GenerateImprovedResponse>();

    const machine = appMachine.provide({
      actors: {
        generateImproved: fromPromise(async ({ input }: { input: { htmlText: string } }) => {
          submitted = input.htmlText;

          return await pending.promise;
        }),
      },
    });

    const actor = createActor(machine);

    actor.start();
    actor.send({ text: DRAFT, type: "SET_TEXT" });
    actor.send({ type: "ANALYSE" });
    actor.send({ type: "GENERATE" });

    expect(actor.getSnapshot().matches("generating")).toBe(true);
    expect(screenOf(actor.getSnapshot())).toBe("analyzed");

    actor.send({ text: "<p>A different draft written while waiting.</p>", type: "SET_TEXT" });

    expect(actor.getSnapshot().context.text).toBe(DRAFT);

    pending.resolve(
      improvedPayload("<p>Send the form before the office closes today.</p>", [
        "simpler_words",
        "simpler_words",
      ])
    );

    await waitFor(actor, (snapshot) => snapshot.matches("improved"));

    expect(submitted).toBe(DRAFT);
    expect(actor.getSnapshot().context.originalText).toBe(DRAFT);
    expect(actor.getSnapshot().context.improvedVersion).toContain("Send the form");
    expect(actor.getSnapshot().context.changesMade).toEqual(["simpler_words"]);
  });

  test("leaving mid-generate aborts the request and a late response does not commit", async () => {
    let signal: AbortSignal | undefined;
    const pending = Promise.withResolvers<GenerateImprovedResponse>();

    const machine = appMachine.provide({
      actors: {
        generateImproved: fromPromise(
          async ({ signal: abortSignal }: { input: { htmlText: string }; signal: AbortSignal }) => {
            signal = abortSignal;

            return await pending.promise;
          }
        ),
      },
    });

    const actor = createActor(machine);

    actor.start();
    actor.send({ text: DRAFT, type: "SET_TEXT" });
    actor.send({ type: "ANALYSE" });
    actor.send({ type: "GENERATE" });
    actor.send({ type: "LEAVE" });

    await waitFor(actor, (snapshot) => snapshot.matches("analyzed"));

    expect(signal?.aborted).toBe(true);

    pending.resolve(improvedPayload("<p>Too late to commit this text.</p>"));
    await Bun.sleep(30);

    expect(actor.getSnapshot().matches("analyzed")).toBe(true);
    expect(actor.getSnapshot().context.improvedVersion).toBe("");
    expect(actor.getSnapshot().context.originalText).toBe("");
  });

  test("an empty improved text stays on analysis", async () => {
    const machine = appMachine.provide({
      actions: {
        notifyEmpty: () => {
          // This test asserts the transition, not the toast.
        },
      },
      actors: {
        generateImproved: fromPromise(
          async () => await Promise.resolve(improvedPayload("<p></p>"))
        ),
      },
    });

    const actor = createActor(machine);

    actor.start();
    actor.send({ text: DRAFT, type: "SET_TEXT" });
    actor.send({ type: "ANALYSE" });
    actor.send({ type: "GENERATE" });

    expect(actor.getSnapshot().matches("generating")).toBe(true);

    await waitFor(actor, (snapshot) => snapshot.matches("analyzed"));

    expect(actor.getSnapshot().context.improvedVersion).toBe("");
  });

  test("an unreadable model payload stays on analysis", async () => {
    const machine = appMachine.provide({
      actions: {
        notifyUnreadable: () => {},
      },
      actors: {
        generateImproved: fromPromise(async (): Promise<GenerateImprovedResponse> => {
          await Promise.resolve();

          return {
            achievedGradeLevel: Number.NaN,
            changesMade: ["simpler_words"],
            improvedText: "<p>Send the form before the office closes today.</p>",
            replacements: [],
          };
        }),
      },
    });

    const actor = createActor(machine);

    actor.start();
    actor.send({ text: DRAFT, type: "SET_TEXT" });
    actor.send({ type: "ANALYSE" });
    actor.send({ type: "GENERATE" });

    await waitFor(actor, (snapshot) => snapshot.matches("analyzed"));

    expect(actor.getSnapshot().context.improvedVersion).toBe("");
    expect(actor.getSnapshot().context.originalText).toBe("");
  });

  test("editing the improved text drops annotations that described the model output", () => {
    const actor = start();
    actor.send({
      seed: {
        changesMade: ["simpler_words"],
        improvedVersion: "<p>Send the form.</p>",
        originalText: DRAFT,
        replacements: [{ original: "submit", replacement: "send", type: "jargon" }],
        viewStep: "improved",
      },
      type: "HYDRATE",
    });
    actor.send({ content: "<p>Send the form today.</p>", type: "UPDATE_IMPROVED" });
    const snapshot: SnapshotFrom<typeof appMachine> = actor.getSnapshot();

    expect(snapshot.matches("improved")).toBe(true);
    expect(snapshot.context.improvedVersion).toBe("<p>Send the form today.</p>");
    expect(snapshot.context.changesMade).toEqual([]);
    expect(snapshot.context.replacements).toEqual([]);
    expect(snapshot.context.improvedMetrics).not.toBeNull();
  });
});
