// Stryker's `thresholds.break` only gates the overall score; this fails if any single file is below it.
import { readFileSync } from "node:fs";

import { Schema } from "effect";

const MIN_SCORE = 80;
const DETECTED = new Set(["Killed", "Timeout"]);
const UNDETECTED = new Set(["Survived", "NoCoverage"]);

const reportSchema = Schema.Struct({
  files: Schema.Record(
    Schema.String,
    Schema.Struct({ mutants: Schema.Array(Schema.Struct({ status: Schema.String })) })
  ),
});

const report = Schema.decodeUnknownSync(reportSchema)(
  JSON.parse(readFileSync("reports/mutation/mutation.json", "utf-8"))
);

const failures = Object.entries(report.files).flatMap(([file, { mutants }]) => {
  const detected = mutants.filter((m) => DETECTED.has(m.status)).length;
  const valid = detected + mutants.filter((m) => UNDETECTED.has(m.status)).length;
  const score = valid === 0 ? 100 : (detected / valid) * 100;

  return score < MIN_SCORE ? [`${file}: ${score.toFixed(2)}%`] : [];
});

if (failures.length > 0) {
  console.error(`Files below ${MIN_SCORE}% mutation score:\n  ${failures.join("\n  ")}`);
  process.exit(1);
}

console.log(`All files at or above ${MIN_SCORE}% mutation score.`);
