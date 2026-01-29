import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import type { GenerateImprovedRequest, AITextImprovementOutput } from "./types";

// Zod schema for AI response validation
const replacementSchema = z.object({
  type: z.enum(["jargon", "acronym"]),
  original: z.string(),
  replacement: z.string(),
  reason: z.string().optional(),
});

const aiOutputSchema = z.object({
  improvedText: z.string().describe("The improved text with HTML preserved if input was HTML"),
  changesMade: z.array(z.string()).describe("List of specific changes made"),
  criticalChanges: z
    .array(z.string())
    .describe("Important changes that significantly alter meaning"),
  replacements: z.array(replacementSchema).describe("Jargon and acronym replacements"),
  simplificationNote: z.string().describe("Brief note about the simplification approach"),
});

function buildSystemPrompt(): string {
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
}

function buildUserPrompt(request: GenerateImprovedRequest): string {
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
}

function getTargetLevelDescription(gradeLevel: number): string {
  if (gradeLevel <= 6) {
    return "Primary school (ages 10-12) - widest reach";
  } else if (gradeLevel <= 8) {
    return "Secondary 1-2 (ages 13-14) - general public";
  } else if (gradeLevel <= 10) {
    return "Secondary 3-4 (ages 15-16)";
  } else if (gradeLevel <= 12) {
    return "Junior College (ages 17-18)";
  } else {
    return "University level - professionals";
  }
}

export async function generateImprovedText(
  request: GenerateImprovedRequest,
): Promise<{ output: AITextImprovementOutput; debugPrompt: string; debugRawResponse: string }> {
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(request);
  const fullDebugPrompt = `SYSTEM:\n${systemPrompt}\n\nUSER:\n${userPrompt}`;

  const { object, usage } = await generateObject({
    model: openai("gpt-4o-mini"),
    schema: aiOutputSchema,
    system: systemPrompt,
    prompt: userPrompt,
    temperature: 0.7,
    maxTokens: 4000,
  });

  // Log usage for debugging
  console.log("AI Usage:", usage);

  const output: AITextImprovementOutput = {
    improvedText: object.improvedText,
    changesMade: object.changesMade || [],
    criticalChanges: object.criticalChanges || [],
    replacements: object.replacements || [],
    simplificationNote: object.simplificationNote || "",
  };

  return {
    output,
    debugPrompt: fullDebugPrompt,
    debugRawResponse: JSON.stringify(object, null, 2),
  };
}
