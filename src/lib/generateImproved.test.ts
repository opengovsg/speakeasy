import { describe, expect, test } from "bun:test";

import { buildUserPrompt } from "./generateImproved";
import type { GenerateImprovedRequest } from "./types";

describe("buildUserPrompt", () => {
  test("does not interpolate 'undefined' when metrics are empty", () => {
    const req: GenerateImprovedRequest = {
      htmlText: "<p>Hello world.</p>",
      metrics: {
        acronyms: [],
        jargonWords: [],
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
        acronyms: [{ acronym: "CPF" }],
        jargonWords: ["utilise"],
        longSentences: 2,
      },
    };

    const prompt = buildUserPrompt(req);
    expect(prompt).toContain("Jargon to replace or explain: utilise");
    expect(prompt).toContain("Acronyms to expand on first use: CPF");
    expect(prompt).toContain("The text contains 2 long sentence(s)");
  });
});
