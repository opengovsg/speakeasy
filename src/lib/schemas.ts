import { z } from "zod";

/** Schema for the streamed /generate-improved response (AI object only; client adds achievedGradeLevel). */
const replacementSchema = z.object({
  type: z.enum(["jargon", "acronym"]),
  original: z.string(),
  replacement: z.string(),
  reason: z.string(),
});

export const streamedImproveResponseSchema = z.object({
  improvedText: z.string(),
  changesMade: z.array(z.string()),
  criticalChanges: z.array(z.string()),
  replacements: z.array(replacementSchema),
  simplificationNote: z.string().optional().default(""),
});

export type StreamedImproveResponse = z.infer<typeof streamedImproveResponseSchema>;

/** Same schema with .describe() for LLM structured output (used by openai.ts). */
export const aiOutputSchema = z.object({
  improvedText: z.string().describe("The improved text with HTML preserved if input was HTML"),
  changesMade: z.array(z.string()).describe("List of specific changes made"),
  criticalChanges: z
    .array(z.string())
    .describe("Important changes that significantly alter meaning"),
  replacements: z
    .array(
      z.object({
        type: z.enum(["jargon", "acronym"] as const),
        original: z.string(),
        replacement: z.string(),
        reason: z.string().describe("Brief explanation for the replacement"),
      }),
    )
    .describe("Jargon and acronym replacements"),
  simplificationNote: z.string().describe("Brief note about the simplification approach"),
});
