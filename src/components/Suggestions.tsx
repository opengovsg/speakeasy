import { AlertCircle, CheckCircle2, Lightbulb } from "lucide-react";

interface ReadabilityMetrics {
  fleschReadingEase: number;
  fleschKincaidGrade: number;
  wordCount: number;
  sentenceCount: number;
  syllableCount: number;
  abbreviationCount: number;
  abbreviations: string[];
  avgWordsPerSentence: number;
  avgSyllablesPerWord: number;
}

interface SuggestionsProps {
  metrics: ReadabilityMetrics;
}

interface Suggestion {
  type: "good" | "warning" | "error";
  message: string;
}

function generateSuggestions(metrics: ReadabilityMetrics): Suggestion[] {
  const suggestions: Suggestion[] = [];

  // Check sentence length
  if (metrics.avgWordsPerSentence > 25) {
    suggestions.push({
      type: "error",
      message: `Your average sentence is ${metrics.avgWordsPerSentence.toFixed(1)} words long. Try breaking long sentences into shorter ones (aim for 15-20 words).`,
    });
  } else if (metrics.avgWordsPerSentence > 20) {
    suggestions.push({
      type: "warning",
      message: `Your sentences average ${metrics.avgWordsPerSentence.toFixed(1)} words. Consider shortening some sentences for better readability.`,
    });
  } else {
    suggestions.push({
      type: "good",
      message: `Good sentence length! Your sentences average ${metrics.avgWordsPerSentence.toFixed(1)} words.`,
    });
  }

  // Check word complexity
  if (metrics.avgSyllablesPerWord > 1.8) {
    suggestions.push({
      type: "error",
      message: `Your words average ${metrics.avgSyllablesPerWord.toFixed(1)} syllables. Use simpler words where possible — choose "use" over "utilize", "help" over "facilitate".`,
    });
  } else if (metrics.avgSyllablesPerWord > 1.6) {
    suggestions.push({
      type: "warning",
      message: `Words average ${metrics.avgSyllablesPerWord.toFixed(1)} syllables. Look for opportunities to use simpler alternatives.`,
    });
  } else {
    suggestions.push({
      type: "good",
      message: `Good word choice! Your words average ${metrics.avgSyllablesPerWord.toFixed(1)} syllables.`,
    });
  }

  // Check abbreviations
  if (metrics.abbreviationCount > 5) {
    suggestions.push({
      type: "error",
      message: `Found ${metrics.abbreviationCount} abbreviations. Spell them out on first use, then use the abbreviation. Example: "Federal Bureau of Investigation (FBI)".`,
    });
  } else if (metrics.abbreviationCount > 0) {
    suggestions.push({
      type: "warning",
      message: `Found ${metrics.abbreviationCount} abbreviation${metrics.abbreviationCount !== 1 ? "s" : ""}. Make sure they{"'"}re explained on first use.`,
    });
  } else {
    suggestions.push({
      type: "good",
      message: "No unexplained abbreviations detected.",
    });
  }

  // Overall readability assessment
  if (metrics.fleschReadingEase < 50) {
    suggestions.push({
      type: "error",
      message:
        "This content requires pre-university or college-level reading skills. For broader accessibility, aim for a score of 60 or higher.",
    });
  } else if (metrics.fleschReadingEase < 60) {
    suggestions.push({
      type: "warning",
      message:
        "This content requires secondary school reading skills. For public-facing content, consider simplifying to reach a score of 60-70.",
    });
  } else if (metrics.fleschReadingEase >= 70) {
    suggestions.push({
      type: "good",
      message: "Excellent! This content is accessible to most readers.",
    });
  }

  // Grade level check
  if (metrics.fleschKincaidGrade > 12) {
    suggestions.push({
      type: "warning",
      message:
        "This requires university-level education to understand. Consider your audience — is this appropriate?",
    });
  }

  return suggestions;
}

export function Suggestions({ metrics }: SuggestionsProps) {
  const suggestions = generateSuggestions(metrics);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
      <div className="flex items-center gap-2 mb-4">
        <Lightbulb className="w-5 h-5 text-slate-700" />
        <h2 className="text-slate-900">Suggestions</h2>
      </div>

      <div className="space-y-3">
        {suggestions.map((suggestion, index) => (
          <div
            key={index}
            className={`flex gap-3 p-3 rounded-lg ${
              suggestion.type === "good"
                ? "bg-green-50 border border-green-200"
                : suggestion.type === "warning"
                  ? "bg-yellow-50 border border-yellow-200"
                  : "bg-red-50 border border-red-200"
            }`}
          >
            {suggestion.type === "good" ? (
              <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle
                className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                  suggestion.type === "warning" ? "text-yellow-600" : "text-red-600"
                }`}
              />
            )}
            <p
              className={
                suggestion.type === "good"
                  ? "text-green-800"
                  : suggestion.type === "warning"
                    ? "text-yellow-800"
                    : "text-red-800"
              }
            >
              {suggestion.message}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Tips */}
      <div className="mt-6 pt-6 border-t border-slate-200">
        <h3 className="text-slate-900 mb-3">Quick Tips for Plain Language</h3>
        <ul className="space-y-2 text-slate-600">
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>
              Use active voice: "We reviewed your application" not "Your application was reviewed"
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>Put the most important information first</span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>Use "you" to speak directly to readers</span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>Replace jargon with everyday words</span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>Break up long paragraphs and use headings</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
