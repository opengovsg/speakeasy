import { describe, expect, mock, test } from "bun:test";

import { createActor, waitFor } from "xstate";

import type { GenerateImprovedResponse } from "../lib/types";

const generateCalls: { htmlText: string; signal: AbortSignal | undefined }[] = [];

const improved: GenerateImprovedResponse = {
  achievedGradeLevel: 4,
  changesMade: ["simpler_words"],
  improvedText: "<p>Send the form before the office closes today.</p>",
  replacements: [],
};

void mock.module("../hooks/useGenerateImproved.ts", () => ({
  generateImprovedText: async (
    request: { htmlText: string },
    signal?: AbortSignal
  ): Promise<GenerateImprovedResponse> => {
    generateCalls.push({ htmlText: request.htmlText, signal });

    return await Promise.resolve(improved);
  },
}));

void mock.module("../hooks/useGenerateImproved", () => ({
  generateImprovedText: async (
    request: { htmlText: string },
    signal?: AbortSignal
  ): Promise<GenerateImprovedResponse> => {
    generateCalls.push({ htmlText: request.htmlText, signal });

    return await Promise.resolve(improved);
  },
}));

const { appMachine } = await import("./appMachine");

const DRAFT = "<p>Citizens must submit the form before the office closes today.</p>";

describe("appMachine generateImproved actor", () => {
  test("the default actor asks the API for the submitted draft", async () => {
    generateCalls.length = 0;
    const actor = createActor(appMachine);

    actor.start();
    actor.send({ text: DRAFT, type: "SET_TEXT" });
    actor.send({ type: "ANALYSE" });
    actor.send({ type: "GENERATE" });

    await waitFor(actor, (snapshot) => snapshot.matches("improved"));

    expect(generateCalls).toHaveLength(1);
    expect(generateCalls[0]?.htmlText).toBe(DRAFT);
    expect(generateCalls[0]?.signal).toBeInstanceOf(AbortSignal);
    expect(actor.getSnapshot().context.improvedVersion).toContain("Send the form");
  });
});
