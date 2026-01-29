import { Hono } from "hono";
import { handle } from "hono/vercel";
import { generateImprovedText } from "../src/lib/openai";
import type { GenerateImprovedRequest, GenerateImprovedResponse } from "../src/lib/types";

// Simple grade level calculation (Flesch-Kincaid)
function calculateGradeLevel(text: string): number {
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const words = text.split(/\s+/).filter((w) => w.length > 0);

  if (sentences.length === 0 || words.length === 0) return 0;

  // Count syllables (simple approximation)
  const countSyllables = (word: string): number => {
    word = word.toLowerCase().replace(/[^a-z]/g, "");
    if (word.length <= 3) return 1;
    const vowels = word.match(/[aeiouy]+/g);
    let count = vowels ? vowels.length : 1;
    if (word.endsWith("e")) count--;
    if (word.endsWith("le") && word.length > 2 && !/[aeiouy]/.test(word[word.length - 3])) count++;
    return Math.max(1, count);
  };

  const totalSyllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const avgWordsPerSentence = words.length / sentences.length;
  const avgSyllablesPerWord = totalSyllables / words.length;

  // Flesch-Kincaid Grade Level formula
  const gradeLevel = 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59;

  return Math.max(0, Math.round(gradeLevel * 10) / 10);
}

const app = new Hono().basePath("/api");

app.post("/generate-improved", async (c) => {
  try {
    const body = await c.req.json<GenerateImprovedRequest>();

    // Validate required fields
    if (!body.text && !body.htmlText) {
      return c.json({ error: "Missing text content" }, 400);
    }

    if (!body.targetGradeLevel) {
      return c.json({ error: "Missing targetGradeLevel" }, 400);
    }

    // Generate improved text using OpenAI
    const { output, debugPrompt, debugRawResponse } = await generateImprovedText(body);

    // Calculate achieved grade level from improved text
    const plainImprovedText = output.improvedText
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const achievedGradeLevel = calculateGradeLevel(plainImprovedText);

    const response: GenerateImprovedResponse = {
      improvedText: output.improvedText,
      changesMade: output.changesMade,
      criticalChanges: output.criticalChanges,
      replacements: output.replacements,
      achievedGradeLevel,
      simplificationNote: output.simplificationNote,
      debugPrompt,
      debugRawResponse,
    };

    return c.json(response);
  } catch (error) {
    console.error("Error generating improved version:", error);

    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";

    return c.json(
      {
        error: "Failed to generate improved version",
        details: errorMessage,
      },
      500,
    );
  }
});

// Health check endpoint
app.get("/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

export default handle(app);
