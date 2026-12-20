import { Cause, Effect, Exit } from "effect";

import { extractPlainText } from "../../src/lib/htmlUtils";
import type { GenerateImprovedRequest } from "../../src/lib/types";
import { runAnalysis } from "../../src/utils/textAnalysis";
import type { BenchmarkItem } from "./loadItems";

function buildFullRequest(htmlText: string): GenerateImprovedRequest {
  const { metrics, detectedAcronyms } = runAnalysis(htmlText);

  return {
    htmlText,
    metrics: {
      acronyms: detectedAcronyms.map((acronym) => ({ acronym })),
      jargonWords: metrics.jargonWords,
      longSentences: metrics.longSentences,
    },
  };
}

export interface GeneratedResult {
  id: string;
  improvedText: string;
  error?: string;
  latencyMs?: number;
}

/** When --generate: call improve pipeline for items without file output; return id -> improvedText. */
export async function generateOutputs(
  items: BenchmarkItem[],
  concurrency: number
): Promise<GeneratedResult[]> {
  const toGenerate = items.filter((item) => item.output == null || item.output.trim() === "");

  if (toGenerate.length === 0) {
    return [];
  }

  console.error(
    `Generating improved text for ${toGenerate.length} inputs (concurrency ${concurrency})...`
  );

  const { runWithGuardrail } = await import("../../src/lib/guardrailRunner");

  return await Effect.runPromise(
    Effect.forEach(
      toGenerate,
      (item) =>
        Effect.gen(function* generateOne() {
          yield* Effect.sync(() => {
            console.error(`  Starting ${item.id}...`);
          });

          const start = Date.now();
          const exit = yield* Effect.exit(
            runWithGuardrail(buildFullRequest(item.input), extractPlainText(item.input))
          );
          const latencyMs = Date.now() - start;

          if (Exit.isSuccess(exit)) {
            return {
              error: undefined,
              id: item.id,
              improvedText: exit.value.improvedText,
              latencyMs,
            };
          }

          const squashed = Cause.squash(exit.cause);
          const error = squashed instanceof Error ? squashed.message : String(squashed);

          return { error, id: item.id, improvedText: "", latencyMs };
        }),
      { concurrency }
    )
  );
}
