import {
  PASSING_MAX_GRADE_LEVEL_SEC1_2,
  PASSING_MAX_GRADE_LEVEL_SEC3_4,
} from "../../src/utils/textAnalysis";
import type { Row } from "./buildRows";
import { countPassingByGrade, formatDelta, round, stats } from "./stats";

export function printSummary(rows: Row[], summaryOut: (msg: string) => void) {
  const hasOutputs = rows.some((r) => r.outputReadingEase != null);
  const hasErrors = rows.some((r) => r.error != null && r.error !== "");
  const hasLatency = rows.some((r) => r.latencyMs != null);
  const inputREs = rows.map((r) => r.inputReadingEase);
  const outputREs = rows
    .filter((r) => r.outputReadingEase != null)
    .map((r) => r.outputReadingEase!);
  const deltas = rows.filter((r) => r.delta != null).map((r) => r.delta!);
  const inputGrades = rows.map((r) => r.inputGradeLevel);
  const outputGrades = rows
    .filter((r) => r.outputGradeLevel != null)
    .map((r) => r.outputGradeLevel!);

  const inputStats = stats(inputREs);
  const inputPassingSec1_2 = countPassingByGrade(inputGrades, PASSING_MAX_GRADE_LEVEL_SEC1_2);
  const inputPassingSec3_4 = countPassingByGrade(inputGrades, PASSING_MAX_GRADE_LEVEL_SEC3_4);

  summaryOut("Summary (inputs):");
  summaryOut(
    `  n=${inputStats.n}  min=${round(inputStats.min)}  max=${round(inputStats.max)}  avg=${round(inputStats.avg)}  median=${round(inputStats.median)}`
  );
  summaryOut(
    `  passing (<= Secondary 1-2): ${inputPassingSec1_2} (${inputStats.n ? Math.round((100 * inputPassingSec1_2) / inputStats.n) : 0}%)`
  );
  summaryOut(
    `  passing (<= Secondary 3-4): ${inputPassingSec3_4} (${inputStats.n ? Math.round((100 * inputPassingSec3_4) / inputStats.n) : 0}%)`
  );

  if (hasOutputs && outputREs.length > 0) {
    const outputStats = stats(outputREs);
    const outputPassingSec1_2 = countPassingByGrade(outputGrades, PASSING_MAX_GRADE_LEVEL_SEC1_2);
    const outputPassingSec3_4 = countPassingByGrade(outputGrades, PASSING_MAX_GRADE_LEVEL_SEC3_4);
    summaryOut("Summary (outputs):");
    summaryOut(
      `  n=${outputStats.n}  min=${round(outputStats.min)}  max=${round(outputStats.max)}  avg=${round(outputStats.avg)}  median=${round(outputStats.median)}`
    );
    summaryOut(
      `  passing (<= Secondary 1-2): ${outputPassingSec1_2} (${outputStats.n ? Math.round((100 * outputPassingSec1_2) / outputStats.n) : 0}%)`
    );
    summaryOut(
      `  passing (<= Secondary 3-4): ${outputPassingSec3_4} (${outputStats.n ? Math.round((100 * outputPassingSec3_4) / outputStats.n) : 0}%)`
    );

    if (deltas.length > 0) {
      const deltaStats = stats(deltas);
      summaryOut(
        `Deltas:            min=${formatDelta(deltaStats.min)}  max=${formatDelta(deltaStats.max)}  avg=${formatDelta(round(deltaStats.avg))}`
      );
    }
  }

  if (hasLatency) {
    const latencyValues = rows.map((r) => r.latencyMs).filter((v): v is number => v != null);

    if (latencyValues.length > 0) {
      const latencyStats = stats(latencyValues);
      summaryOut(
        `Latency (ms):    min=${latencyStats.min}  max=${latencyStats.max}  avg=${round(latencyStats.avg)}  median=${round(latencyStats.median)}`
      );
    }
  }

  if (hasErrors) {
    const errorCount = rows.filter((r) => r.error != null && r.error !== "").length;
    summaryOut(`Errors:           ${errorCount}/${rows.length}`);
  }
}
