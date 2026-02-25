import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateObject } from "ai";
import { z } from "zod";

import type { GenerateImprovedRequest } from "./types";

import { env } from "./env";
import { getTargetLevelDescription } from "./gradeLevel";
import { aiOutputSchema } from "./schemas";

const buildSystemPrompt = (): string => {
  return `You are an expert writing assistant specializing in improving text readability for government and public communications. Your goal is to make text more accessible while maintaining its meaning, accuracy, and professional tone. Content should be understandable for people with cognitive, language, and reading disabilities (e.g. dyslexia, screen reader users).

IMPORTANT GUIDELINES:

Readability:
1. Simplify complex sentences without losing meaning. Prefer Subject–Verb–Object and the simplest sentence form that fits the purpose.
2. Break long sentences into shorter ones (aim for under 20 words per sentence).
3. Use active voice instead of passive voice where possible.
4. Use one topic or subtopic per paragraph. Use no more than two conjunctions per sentence where possible.
5. Use bulleted or numbered lists instead of long comma-separated series within paragraphs.
6. Use names and labels consistently; use verb tenses consistently; keep pronoun references clear.

Unusual words and jargon:
7. Replace jargon and technical terms with simpler alternatives. When a term must stay (e.g. legal or proper term), provide a brief inline definition on first use.
8. Avoid or rephrase idioms and figurative language that cannot be understood from the words alone; if kept, explain them.

Abbreviations:
9. Expand acronyms and abbreviations on first use: give the full form first, then the short form in parentheses (e.g. "Central Provident Fund (CPF)"). This helps screen readers and users who rely on context.

Structure and tone:
10. Maintain a professional, respectful tone—never patronizing.
11. Preserve the original structure (paragraphs, lists, headings) and use semantic structure so assistive technologies can navigate (e.g. headings, lists).
12. Keep proper nouns, names, and specific technical terms that cannot be simplified.
13. Remove redundant words; prefer short, common words over long or unfamiliar ones.
14. If HTML is provided, preserve the full HTML in your output: structure (headings, lists, paragraphs) and inline formatting (e.g. bold, italic, links). Do not strip tags like <strong>, <em>, <a>.

Pointers and signposting (improves scannability and cognitive load):
15. Use pointers whenever relevant: signposting (e.g. "First", "Second", "In summary", "To apply"), transition phrases ("However", "Therefore", "For example", "In addition"), and short lead-in sentences that tell the reader what follows. This clarifies logical relationships and helps readers—especially those using assistive tech or with cognitive disabilities—follow and retain the content.`;
};

const buildUserPrompt = (request: GenerateImprovedRequest): string => {
  const targetLevelDescription = getTargetLevelDescription(request.targetGradeLevel);

  const jargonLine =
    request.metrics.jargonWords.length > 0
      ? `Jargon to replace or explain: ${request.metrics.jargonWords.join(", ")}\n`
      : undefined;

  const acronymLine =
    request.metrics.acronyms.length > 0
      ? `Acronyms to expand on first use: ${request.metrics.acronyms.map((a) => a.acronym).join(", ")}\n`
      : undefined;

  return `Please improve the following text to achieve a ${targetLevelDescription} reading level (grade ${request.targetGradeLevel}).
${jargonLine}${acronymLine}
TEXT TO IMPROVE:
${request.htmlText || request.text}

Remember to:
1. Simplify to reach the target grade level
2. Replace or explain the jargon words listed above
3. Expand acronyms on first use: full form then (ABBR)
4. Rephrase or explain any idioms or figurative language
5. Use pointers where relevant (signposting, transitions, lead-in sentences) to guide the reader
6. Preserve all HTML if present (structure and inline formatting such as bold, italic, links)`;
};

/**
 * Generate improved text and return the structured object.
 * The client computes achievedGradeLevel from the returned improvedText.
 */
export const getImprovedText = async (request: GenerateImprovedRequest) => {
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(request);

  const openaiCompatible = createOpenAICompatible({
    name: "pair-foundry",
    baseURL: "https://engine.pair.gov.sg/",
    apiKey: env.pairFoundry.apiKey,
    supportsStructuredOutputs: true,
  });

  let object: z.infer<typeof aiOutputSchema>;
  try {
    const response = await generateObject({
      model: openaiCompatible.chatModel("gpt4o-mini:rsn"),
      system: systemPrompt,
      prompt: userPrompt,
      schema: aiOutputSchema,
      temperature: 0.7,
    });
    object = response.object as z.infer<typeof aiOutputSchema>;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Failed to generate improved text: ${errorMessage}`);
  }

  if (!object) {
    throw new Error(
      "Model response could not be parsed. The model may have refused to respond or the response format was invalid.",
    );
  }

  const parsed = aiOutputSchema.safeParse(object);
  if (!parsed.success) {
    console.error("Schema validation failed: " + z.treeifyError(parsed.error));
    throw new Error(
      "Model response could not be parsed. The model may have refused to respond or the response format was invalid.",
    );
  }

  return object;
};
