import { calculateReadability, getEducationLevel } from "../../src/utils/textAnalysis";
import type { GeneratedResult } from "./generateOutputs";
import type { BenchmarkItem } from "./loadItems";

export interface Row {
  id: string;
  beforeReadingLevel: string;
  afterReadingLevel: string;
  inputGradeLevel: number;
  inputReadingEase: number;
  outputGradeLevel?: number;
  outputReadingEase?: number;
  delta?: number;
  error?: string;
  latencyMs?: number;
}

export function buildRows(items: BenchmarkItem[], generatedResults: GeneratedResult[]): Row[] {
  const generatedTextById = new Map(generatedResults.map((r) => [r.id, r.improvedText]));
  const generatedErrorById = new Map(
    generatedResults.flatMap((r) => (r.error ? [[r.id, r.error]] : []))
  );
  const generatedLatencyById = new Map(
    generatedResults.flatMap((r) => (r.latencyMs == null ? [] : [[r.id, r.latencyMs]]))
  );

  const rows: Row[] = [];

  for (const item of items) {
    const inputMetrics = calculateReadability(item.input);
    const inputRE = inputMetrics.readingEase;
    const beforeLevel = getEducationLevel(inputMetrics.gradeLevel);

    const row: Row = {
      afterReadingLevel: "",
      beforeReadingLevel: beforeLevel.level,
      id: item.id,
      inputGradeLevel: inputMetrics.gradeLevel,
      inputReadingEase: inputRE,
    };

    const outputText = item.output?.trim() ?? generatedTextById.get(item.id)?.trim();

    if (outputText != null && outputText !== "") {
      const outputMetrics = calculateReadability(outputText);
      row.outputGradeLevel = outputMetrics.gradeLevel;
      row.outputReadingEase = outputMetrics.readingEase;
      row.delta = outputMetrics.readingEase - inputRE;
      row.afterReadingLevel = getEducationLevel(outputMetrics.gradeLevel).level;
    }

    const genErr = generatedErrorById.get(item.id);

    if (genErr) {
      row.error = genErr;
    }
    const genLatency = generatedLatencyById.get(item.id);

    if (genLatency != null) {
      row.latencyMs = genLatency;
    }

    rows.push(row);
  }

  return rows;
}
