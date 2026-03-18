import { describe, test, expect } from "bun:test";

import type { GenerateImprovedRequest } from "./types";

import { buildUserPrompt } from "./generateImproved";

describe("buildUserPrompt", () => {
  test("does not interpolate 'undefined' when metrics are empty", () => {
    const req: GenerateImprovedRequest = {
      htmlText: "<p>Hello world.</p>",
      metrics: {
        jargonWords: [],
        acronyms: [],
        longSentences: 0,
      },
    };

    const prompt = buildUserPrompt(req);
    expect(prompt.includes("undefined")).toBe(false);
  });

  test("includes jargon/acronyms/long-sentence lines when present", () => {
    const req: GenerateImprovedRequest = {
      htmlText: "<p>Hello world.</p>",
      metrics: {
        jargonWords: ["utilise"],
        acronyms: [{ acronym: "CPF" }],
        longSentences: 2,
      },
    };

    const prompt = buildUserPrompt(req);
    expect(prompt).toContain("Jargon to replace or explain: utilise");
    expect(prompt).toContain("Acronyms to expand on first use: CPF");
    expect(prompt).toContain("The text contains 2 long sentence(s)");
  });
});
