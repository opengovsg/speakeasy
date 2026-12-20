import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";

import { createActor, fromPromise, waitFor } from "xstate";
import type { Actor, SnapshotFrom } from "xstate";

import { sileo } from "../lib/toast";
import type { GenerateImprovedResponse } from "../lib/types";
import { calculateReadability, runAnalysis } from "../utils/textAnalysis";
import { appMachine, hasDraftText, screenOf } from "./appMachine";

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

const LONG_DRAFT =
  "<p>Applicants who wish to renew their HDB flat lease under the SERS programme must complete the necessary paperwork and provide all supporting documents to the relevant officers before the stated deadline at the end of this calendar year.</p>";

const EMPTY_CONTEXT = {
  changesMade: [],
  detectedAcronyms: [],
  detectedLongSentences: [],
  improvedMetrics: null,
  improvedVersion: "",
  metrics: null,
  originalText: "",
  replacements: [],
  submittedText: "",
  text: "",
};

const errorWith = (name: string, status?: number) =>
  Object.assign(new Error(`${name} failure`), { name, status });

const generateWith = async (
  generate: () => Promise<GenerateImprovedResponse>,
  actions: Parameters<typeof appMachine.provide>[0]["actions"] = {}
) => {
  const actor = createActor(
    appMachine.provide({ actions, actors: { generateImproved: fromPromise(generate) } })
  );

  actor.start();
  toAnalyzed(actor);
  actor.send({ type: "GENERATE" });

  expect(actor.getSnapshot().matches("generating")).toBe(true);

  await waitFor(actor, (snapshot) => !snapshot.matches("generating"), { timeout: 1000 });

  return actor;
};

describe("appMachine transitions and context", () => {
  let errorToast: ReturnType<typeof spyOn<typeof sileo, "error">>;

  beforeEach(() => {
    errorToast = spyOn(sileo, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorToast.mockRestore();
  });

  const lastToastTitle = () => errorToast.mock.calls.at(-1)?.[0].title;

  test("starts on the editor with an empty context", () => {
    const snapshot = start().getSnapshot();

    expect(appMachine.id).toBe("app");
    expect(snapshot.matches("default")).toBe(true);
    expect(screenOf(snapshot)).toBe("default");
    expect(snapshot.context).toEqual(EMPTY_CONTEXT);
  });

  test("hasDraftText ignores markup and whitespace", () => {
    expect(hasDraftText("")).toBe(false);
    expect(hasDraftText("   ")).toBe(false);
    expect(hasDraftText("<p></p>")).toBe(false);
    expect(hasDraftText("<p> <br> </p>")).toBe(false);
    expect(hasDraftText("<p>Hi</p>")).toBe(true);
  });

  test("hydrating with an empty seed returns to an empty editor from any screen", () => {
    const actor = start();
    toAnalyzed(actor);

    actor.send({ seed: {}, type: "HYDRATE" });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("default")).toBe(true);
    expect(snapshot.context).toEqual(EMPTY_CONTEXT);
  });

  test("hydrating the improved screen restores every seeded field", () => {
    const { metrics } = runAnalysis(DRAFT);
    const improvedMetrics = calculateReadability("<p>Send the form.</p>");

    const seed = {
      changesMade: ["simpler_words" as const],
      detectedAcronyms: ["HDB"],
      detectedLongSentences: ["A long sentence."],
      improvedMetrics,
      improvedVersion: "<p>Send the form.</p>",
      metrics,
      originalText: DRAFT,
      replacements: [{ original: "submit", replacement: "send", type: "jargon" as const }],
      text: DRAFT,
    };

    const actor = start();

    actor.send({ seed: { ...seed, viewStep: "improved" }, type: "HYDRATE" });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("improved")).toBe(true);
    expect(screenOf(snapshot)).toBe("improved");
    expect(snapshot.context).toEqual({ ...seed, submittedText: DRAFT });
  });

  test("hydrating with explicit null metrics keeps them null", () => {
    const actor = start();

    actor.send({
      seed: { improvedMetrics: null, metrics: null, text: DRAFT, viewStep: "default" },
      type: "HYDRATE",
    });

    expect(actor.getSnapshot().context.metrics).toBeNull();
    expect(actor.getSnapshot().context.improvedMetrics).toBeNull();
  });

  test("hydrating analysis keeps seeded metrics instead of recomputing them", () => {
    const stale = runAnalysis("<p>Short.</p>").metrics;
    const actor = start();

    actor.send({
      seed: { detectedAcronyms: ["X"], metrics: stale, text: LONG_DRAFT, viewStep: "analyzed" },
      type: "HYDRATE",
    });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("analyzed")).toBe(true);
    expect(snapshot.context.metrics).toEqual(stale);
    expect(snapshot.context.detectedAcronyms).toEqual(["X"]);
  });

  test("hydrating analysis without text, or a default seed with text, stays on the editor", () => {
    const actor = start();

    actor.send({ seed: { viewStep: "analyzed" }, type: "HYDRATE" });

    expect(actor.getSnapshot().matches("default")).toBe(true);

    actor.send({ seed: { text: DRAFT, viewStep: "default" }, type: "HYDRATE" });

    expect(actor.getSnapshot().matches("default")).toBe(true);
    expect(actor.getSnapshot().context.text).toBe(DRAFT);
  });

  test("reset clears everything and returns to the editor", () => {
    const actor = start();
    actor.send({
      seed: { improvedVersion: "<p>Send.</p>", originalText: DRAFT, viewStep: "improved" },
      type: "HYDRATE",
    });

    actor.send({ type: "RESET" });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("default")).toBe(true);
    expect(snapshot.context).toEqual(EMPTY_CONTEXT);
  });

  test("analyse ignores an empty draft", () => {
    const actor = start();
    actor.send({ text: "<p> </p>", type: "SET_TEXT" });
    actor.send({ type: "ANALYSE" });

    expect(actor.getSnapshot().matches("default")).toBe(true);
    expect(actor.getSnapshot().context.metrics).toBeNull();
  });

  test("analyse recomputes stale seeded analysis for the current draft", () => {
    const stale = runAnalysis("<p>Short.</p>").metrics;
    const actor = start();
    actor.send({
      seed: { detectedAcronyms: ["X"], metrics: stale, text: LONG_DRAFT, viewStep: "default" },
      type: "HYDRATE",
    });

    actor.send({ type: "ANALYSE" });
    const snapshot = actor.getSnapshot();
    const expected = runAnalysis(LONG_DRAFT);

    expect(snapshot.matches("analyzed")).toBe(true);
    expect(snapshot.context.metrics).toEqual(expected.metrics);
    expect(snapshot.context.detectedAcronyms).toEqual(["HDB", "SERS"]);
    expect(snapshot.context.detectedLongSentences).toEqual(expected.detectedLongSentences);
  });

  test("typing on the editor drops stale seeded analysis", () => {
    const actor = start();
    actor.send({
      seed: {
        detectedAcronyms: ["X"],
        detectedLongSentences: ["Y"],
        metrics: runAnalysis(DRAFT).metrics,
        text: DRAFT,
        viewStep: "default",
      },
      type: "HYDRATE",
    });

    actor.send({ text: LONG_DRAFT, type: "SET_TEXT" });
    const { context } = actor.getSnapshot();

    expect(context.text).toBe(LONG_DRAFT);
    expect(context.metrics).toBeNull();
    expect(context.detectedAcronyms).toEqual([]);
    expect(context.detectedLongSentences).toEqual([]);
  });

  test("back clears the analysis but keeps the draft", () => {
    const actor = start();
    actor.send({ text: LONG_DRAFT, type: "SET_TEXT" });
    actor.send({ type: "ANALYSE" });

    expect(actor.getSnapshot().context.detectedLongSentences).not.toEqual([]);

    actor.send({ type: "BACK" });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("default")).toBe(true);
    expect(snapshot.context.text).toBe(LONG_DRAFT);
    expect(snapshot.context.metrics).toBeNull();
    expect(snapshot.context.detectedAcronyms).toEqual([]);
    expect(snapshot.context.detectedLongSentences).toEqual([]);
  });

  test("editing on the analysis screen re-analyses the new text", () => {
    const actor = start();
    toAnalyzed(actor);

    actor.send({ text: LONG_DRAFT, type: "SET_TEXT" });
    const snapshot = actor.getSnapshot();
    const expected = runAnalysis(LONG_DRAFT);

    expect(snapshot.matches("analyzed")).toBe(true);
    expect(snapshot.context.text).toBe(LONG_DRAFT);
    expect(snapshot.context.metrics).toEqual(expected.metrics);
    expect(snapshot.context.detectedAcronyms).toEqual(["HDB", "SERS"]);
    expect(snapshot.context.detectedLongSentences).toEqual(expected.detectedLongSentences);
  });

  test("clearing the draft on analysis keeps the cleared text and drops long sentences", () => {
    const actor = start();
    actor.send({ text: LONG_DRAFT, type: "SET_TEXT" });
    actor.send({ type: "ANALYSE" });

    actor.send({ text: "<p> </p>", type: "SET_TEXT" });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches("default")).toBe(true);
    expect(snapshot.context.text).toBe("<p> </p>");
    expect(snapshot.context.detectedLongSentences).toEqual([]);
  });

  test("a plain-text result is wrapped in paragraphs and fully committed", async () => {
    const actor = await generateWith(
      async () => await Promise.resolve(improvedPayload("Send the form today."))
    );

    const { context } = actor.getSnapshot();

    expect(actor.getSnapshot().matches("improved")).toBe(true);
    expect(context.improvedVersion).toBe("<p>Send the form today.</p>");
    expect(context.improvedMetrics).toEqual(calculateReadability("<p>Send the form today.</p>"));
    expect(context.replacements).toEqual([
      { original: "submit", replacement: "send", type: "jargon" },
    ]);
    expect(context.text).toBe(DRAFT);
    expect(context.submittedText).toBe(DRAFT);
    expect(errorToast).not.toHaveBeenCalled();
  });

  test("a heading-only result is kept as-is", async () => {
    const actor = await generateWith(
      async () => await Promise.resolve(improvedPayload("<h2>Send the form today.</h2>"))
    );

    expect(actor.getSnapshot().context.improvedVersion).toBe("<h2>Send the form today.</h2>");
  });

  test("an empty result warns the user", async () => {
    const actor = await generateWith(async () => await Promise.resolve(improvedPayload("<p></p>")));

    expect(actor.getSnapshot().matches("analyzed")).toBe(true);
    expect(lastToastTitle()).toBe("The improved text came back empty. Please try again.");
  });

  test("an unreadable result warns the user", async () => {
    const actor = await generateWith(
      async () =>
        await Promise.resolve({
          ...improvedPayload("<p>Send it.</p>"),
          achievedGradeLevel: Number.NaN,
        })
    );

    expect(actor.getSnapshot().matches("analyzed")).toBe(true);
    expect(lastToastTitle()).toBe("We couldn't read the improved text. Please try again.");
  });

  test("an aborted request returns to analysis without reporting a failure", async () => {
    let failures = 0;

    const actor = await generateWith(async () => await Promise.reject(errorWith("AbortError")), {
      notifyFailure: () => {
        failures += 1;
      },
    });

    expect(actor.getSnapshot().matches("analyzed")).toBe(true);
    expect(failures).toBe(0);
    expect(errorToast).not.toHaveBeenCalled();
  });

  test("a too-large request shows the shorten-your-text message", async () => {
    const actor = await generateWith(async () => await Promise.reject(errorWith("ApiError", 413)));

    expect(actor.getSnapshot().matches("analyzed")).toBe(true);
    expect(lastToastTitle()).toBe("Your text is too long. Please shorten it and try again.");
  });

  test("a schema failure from the request shows the unreadable message", async () => {
    const actor = await generateWith(
      async () => await Promise.reject(errorWith("SchemaError", 500))
    );

    expect(actor.getSnapshot().matches("analyzed")).toBe(true);
    expect(lastToastTitle()).toBe("We couldn't read the improved text. Please try again.");
  });

  test("a non-Error rejection shows a generic message", async () => {
    const actor = await generateWith(
      // oxlint-disable-next-line prefer-promise-reject-errors -- exercising the non-Error fallback
      async () => await Promise.reject("boom")
    );

    expect(actor.getSnapshot().matches("analyzed")).toBe(true);
    expect(lastToastTitle()).toBe("Something went wrong. Please try again.");
  });

  test("editing the improved text recomputes its metrics", () => {
    const actor = start();
    actor.send({ seed: { viewStep: "improved" }, type: "HYDRATE" });
    actor.send({ content: LONG_DRAFT, type: "UPDATE_IMPROVED" });

    expect(actor.getSnapshot().context.improvedMetrics).toEqual(calculateReadability(LONG_DRAFT));
  });
});
