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
    expect(prompt).toContain("prefer short words (1-2 syllables).\n\n<user_text>");
    expect(prompt).not.toContain("Jargon to replace or explain:");
    expect(prompt).not.toContain("Acronyms to expand on first use:");
    expect(prompt).not.toContain("long sentence(s)");
    expect(prompt).toContain("Before returning, ensure:");
    expect(prompt).toContain("No sentence exceeds 20 words.");
    expect(prompt).toContain("Average sentence length is under 15 words.");
  });

  test("includes jargon/acronyms/long-sentence lines when present", () => {
    const req: GenerateImprovedRequest = {
      htmlText: "<p>Hello world.</p>",
      metrics: {
        acronyms: [{ acronym: "CPF" }, { acronym: "HDB" }],
        jargonWords: ["utilise", "leverage"],
        longSentences: 2,
      },
    };

    const prompt = buildUserPrompt(req);
    expect(prompt).toContain("Jargon to replace or explain: utilise, leverage\n");
    expect(prompt).toContain("Acronyms to expand on first use: CPF, HDB\n");
    expect(prompt).toContain("The text contains 2 long sentence(s) (20+ words).");
  });
});
