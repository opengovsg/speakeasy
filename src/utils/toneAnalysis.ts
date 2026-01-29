export interface ToneAnalysis {
  // Tone assessment
  toneRating: "professional" | "patronizing" | "neutral";
  toneDescription: string;
  toneSuggestions: string[];

  // Coherence assessment
  coherenceRating: "strong" | "moderate" | "weak";
  coherenceDescription: string;
  coherenceSuggestions: string[];

  // Whether AI was used for analysis
  usedAI: boolean;
}

export async function analyzeToneAndCoherence(text: string): Promise<ToneAnalysis> {
  // Replace with your OpenAI API key
  // Note: For security, this should be set as an environment variable
  const apiKey =
    typeof import.meta !== "undefined" && import.meta.env
      ? import.meta.env.VITE_OPENAI_API_KEY
      : undefined;

  if (!apiKey || apiKey === "YOUR_OPENAI_API_KEY") {
    // Return mock data for demo purposes when no API key is configured
    return getMockAnalysis(text);
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are an expert writing analyst for government and public communications. Analyze the provided text and return a JSON object with the following structure:
{
  "toneRating": "professional" | "patronizing" | "neutral",
  "toneDescription": "Brief assessment of whether the tone is adult, professional, and trustworthy (2-3 sentences)",
  "toneSuggestions": ["2-3 specific suggestions to improve professional tone"],
  "coherenceRating": "strong" | "moderate" | "weak",
  "coherenceDescription": "Assessment of logical flow, cause-and-effect relationships, and whether ideas connect coherently (2-3 sentences)",
  "coherenceSuggestions": ["2-3 specific suggestions to improve logical flow and coherence"]
}

TONE CRITERIA:
- Professional: Adult language that maintains authority without being condescending
- Patronizing: Over-simplified or talking down to readers
- Neutral: Clear but needs more professional polish

COHERENCE CRITERIA:
- Strong: Clear cause-and-effect, logical transitions, ideas flow naturally
- Moderate: Generally logical but some jumps in reasoning
- Weak: Disconnected ideas, unclear relationships, poor flow`,
          },
          {
            role: "user",
            content: text,
          },
        ],
        temperature: 0.7,
        max_tokens: 600,
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error("No content in response");
    }

    // Parse the JSON response
    const analysis = JSON.parse(content);
    return { ...analysis, usedAI: true };
  } catch (error) {
    console.error("Error analyzing tone and coherence:", error);
    // Fallback to mock data on error
    return getMockAnalysis(text);
  }
}

function getMockAnalysis(text: string): ToneAnalysis {
  // Simple heuristic-based mock analysis
  const wordCount = text.split(/\s+/).length;
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const hasSecondPerson = /\b(you|your)\b/i.test(text);
  const hasFirstPerson = /\b(we|our|us)\b/i.test(text);
  const avgWordsPerSentence = wordCount / sentences.length;

  // Check for transition words
  const transitionWords =
    /\b(however|therefore|thus|furthermore|moreover|consequently|additionally|for example|in contrast|similarly|meanwhile|as a result|on the other hand)\b/gi;
  const transitionMatches = text.match(transitionWords) || [];
  const transitionDensity = transitionMatches.length / sentences.length;

  // Check for overly simple language
  const verySimpleWords = /\b(very|really|quite|pretty|some|thing)\b/gi;
  const simpleWordMatches = text.match(verySimpleWords) || [];
  const simpleWordDensity = simpleWordMatches.length / wordCount;

  // Tone assessment
  let toneRating: "professional" | "patronizing" | "neutral" = "neutral";
  let toneDescription = "";
  const toneSuggestions: string[] = [];

  if (simpleWordDensity > 0.05 && avgWordsPerSentence < 10) {
    toneRating = "patronizing";
    toneDescription =
      "The writing may be overly simplified, which could come across as patronizing to adult readers. While clarity is important, the language could maintain more professional sophistication.";
    toneSuggestions.push(
      "Avoid overly simplistic language that might seem condescending to educated adults",
    );
    toneSuggestions.push("Use precise, professional vocabulary while maintaining clarity");
  } else if (
    hasFirstPerson &&
    hasSecondPerson &&
    avgWordsPerSentence >= 12 &&
    avgWordsPerSentence <= 22
  ) {
    toneRating = "professional";
    toneDescription =
      "The tone strikes a good balance between accessibility and professionalism. It maintains authority while remaining approachable and trustworthy for adult readers.";
    toneSuggestions.push("Continue maintaining this professional yet accessible tone");
  } else {
    toneRating = "neutral";
    toneDescription =
      "The tone is clear and neutral. Consider adding more direct language to build trust and authority while maintaining professionalism appropriate for adult readers.";
    toneSuggestions.push("Use active voice and direct language to build authority");
    toneSuggestions.push("Balance professional vocabulary with accessibility");
  }

  // Coherence assessment
  let coherenceRating: "strong" | "moderate" | "weak" = "moderate";
  let coherenceDescription = "";
  const coherenceSuggestions: string[] = [];

  if (transitionDensity >= 0.3) {
    coherenceRating = "strong";
    coherenceDescription =
      "The text demonstrates strong logical flow with clear transitions and cause-and-effect relationships. Ideas connect naturally, making the content easy to follow.";
    coherenceSuggestions.push(
      "Maintain the strong use of transitional phrases and logical connections",
    );
  } else if (transitionDensity >= 0.15) {
    coherenceRating = "moderate";
    coherenceDescription =
      "The text has reasonable coherence with some logical connections. Adding more transitional phrases could strengthen the flow and make cause-and-effect relationships clearer.";
    coherenceSuggestions.push(
      "Add transitional phrases (however, therefore, for example) to connect ideas more clearly",
    );
    coherenceSuggestions.push("Make cause-and-effect relationships more explicit");
  } else {
    coherenceRating = "weak";
    coherenceDescription =
      "The text could benefit from stronger logical connections. Ideas may feel disconnected, making it harder for readers to follow the argument or narrative flow.";
    coherenceSuggestions.push("Add transitional phrases to connect sentences and paragraphs");
    coherenceSuggestions.push("Ensure each sentence logically follows from the previous one");
    coherenceSuggestions.push(
      'Make cause-and-effect relationships explicit (e.g., "As a result...", "Because of this...")',
    );
  }

  return {
    toneRating,
    toneDescription,
    toneSuggestions,
    coherenceRating,
    coherenceDescription,
    coherenceSuggestions,
    usedAI: false,
  };
}
