import { Hono } from "hono";
import { handle } from "hono/vercel";
import { generateImprovedText } from "../src/lib/openai";
import { calculateGradeLevel } from "../src/lib/gradeLevel";
import type { GenerateImprovedRequest, GenerateImprovedResponse } from "../src/lib/types";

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

export const config = {
  runtime: "edge",
};

export default handle(app);
