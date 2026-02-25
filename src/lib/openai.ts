import { streamObject } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { env } from "./env";
import { aiOutputSchema } from "./schemas";
import type { GenerateImprovedRequest } from "./types";
import { getTargetLevelDescription } from "./gradeLevel";

const buildSystemPrompt = (): string => {
  return `You are an expert writing assistant specializing in improving text readability for government and public communications. Your goal is to make text more accessible while maintaining its meaning, accuracy, and professional tone.

IMPORTANT GUIDELINES:
1. Simplify complex sentences without losing meaning
2. Replace jargon and technical terms with simpler alternatives
3. Expand acronyms on first use (e.g., "CPF" becomes "Central Provident Fund (CPF)")
4. Break long sentences into shorter ones (aim for under 20 words per sentence)
5. Use active voice instead of passive voice where possible
6. Maintain a professional, respectful tone - never patronizing
7. Preserve the original structure (paragraphs, lists, headings) as much as possible
8. Keep proper nouns, names, and specific technical terms that cannot be simplified
9. If HTML is provided, preserve the HTML structure in your output`;
};

const buildUserPrompt = (request: GenerateImprovedRequest): string => {
  const targetLevelDescription = getTargetLevelDescription(request.targetGradeLevel);

  return `Please improve the following text to achieve a ${targetLevelDescription} reading level.

CURRENT TEXT METRICS:
- Current reading level: ${request.educationLevel}
- Reading ease score: ${request.metrics.readingEaseScore}/100
- Average words per sentence: ${request.metrics.avgWordsPerSentence}
- Average syllables per word: ${request.metrics.avgSyllablesPerWord}
- Jargon words detected: ${request.metrics.jargonWords.join(", ") || "None"}
- Acronyms detected: ${request.metrics.acronyms.map((a) => a.acronym).join(", ") || "None"}

TARGET: Grade level ${request.targetGradeLevel} (${targetLevelDescription})

TEXT TO IMPROVE:
${request.htmlText || request.text}

Remember to:
1. Simplify to reach the target grade level
2. Replace or explain the jargon words listed above
3. Expand acronyms on first use
4. Maintain HTML structure if present`;
};

/**
 * Stream the improved-text object so the first bytes are sent within Edge's 25s limit.
 * The client should read the stream, parse the final JSON, and compute achievedGradeLevel.
 */
export const streamImprovedText = (request: GenerateImprovedRequest) => {
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(request);

  const openaiCompatible = createOpenAICompatible({
    name: "pair-foundry",
    baseURL: "https://engine.pair.gov.sg/",
    apiKey: env.pairFoundry.apiKey,
    supportsStructuredOutputs: true,
  });
  const model = openaiCompatible.chatModel("gpt4o-mini:rsn");

  return streamObject({
    model,
    schema: aiOutputSchema,
    system: systemPrompt,
    prompt: userPrompt,
    temperature: 0.7,
  });
};
