import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-044aeb7a/health", (c) => {
  return c.json({ status: "ok" });
});

// Generate improved version endpoint
app.post("/make-server-044aeb7a/generate-improved-version", async (c) => {
  try {
    const body = await c.req.json();
    const { text, metrics, toneAnalysis, readingLevel, educationLevel } = body;

    // Validate required fields
    if (!text || !metrics || !toneAnalysis) {
      return c.json({ error: "Missing required fields" }, 400);
    }

    // Get OpenAI API key from environment
    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) {
      console.log("OpenAI API key not found in environment variables");
      return c.json({ error: "OpenAI API key not configured on server" }, 500);
    }

    // Call OpenAI API
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a professional copywriter specializing in plain language and readability. Your task is to improve text based on readability analysis while maintaining accuracy, coherence, and appropriate tone.",
          },
          {
            role: "user",
            content: `Please improve the following text based on these analysis results:

ORIGINAL TEXT:
${text}

READABILITY ANALYSIS:
- Reading Ease Score: ${Math.round(metrics.fleschReadingEase)}/100 (${readingLevel})
- Education Level: ${educationLevel}
- Average words per sentence: ${Math.round(metrics.avgWordsPerSentence)}
- Average syllables per word: ${Math.round(metrics.avgSyllablesPerWord)}
- Complex words: ${metrics.complexWordCount} (${metrics.complexWordPercentage.toFixed(1)}%)
- Abbreviations found: ${metrics.abbreviations.join(", ") || "None"}

TONE ANALYSIS:
- Tone Rating: ${toneAnalysis.toneRating}
- Description: ${toneAnalysis.toneDescription}
${toneAnalysis.toneSuggestions && toneAnalysis.toneSuggestions.length > 0 ? `- Suggestions: ${toneAnalysis.toneSuggestions.join("; ")}` : ""}

COHERENCE ANALYSIS:
- Coherence Rating: ${toneAnalysis.coherenceRating}
- Description: ${toneAnalysis.coherenceDescription}
${toneAnalysis.coherenceSuggestions && toneAnalysis.coherenceSuggestions.length > 0 ? `- Suggestions: ${toneAnalysis.coherenceSuggestions.join("; ")}` : ""}

INSTRUCTIONS:
1. Improve the text by:
   - Simplifying complex words where appropriate
   - Breaking up long sentences (aim for 15-20 words per sentence)
   - Defining abbreviations on first use
   - Improving logical flow and coherence
   - Ensuring professional and trustworthy tone

2. Maintain:
   - The original message and meaning (accuracy and faithfulness)
   - All factual information
   - The brand voice and tone
   - Appropriate formality level

3. Return ONLY the improved text, without any explanations or meta-commentary.`,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    const data = await response.json();

    if (data.error) {
      console.log("OpenAI API Error:", data.error);
      return c.json({ error: data.error.message || "OpenAI API error" }, 500);
    }

    const improvedText = data.choices[0].message.content.trim();
    return c.json({ improvedText });

  } catch (error) {
    console.log("Error generating improved version:", error);
    return c.json({ 
      error: error instanceof Error ? error.message : "Unknown error occurred" 
    }, 500);
  }
});

Deno.serve(app.fetch);