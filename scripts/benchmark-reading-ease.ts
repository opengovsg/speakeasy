import { join } from "node:path";

import { buildRows } from "./benchmark/buildRows";
import { CSV_FLAG, GENERATE_FLAG, parseConcurrency } from "./benchmark/cli";
import { generateOutputs } from "./benchmark/generateOutputs";
import { loadBenchmarkItems } from "./benchmark/loadItems";
import { printReport } from "./benchmark/report";

const BENCHMARK_INPUTS_DIR = join(import.meta.dir, "benchmark-inputs");
const CONCURRENCY = parseConcurrency();
const BENCHMARK_ITEMS = loadBenchmarkItems(BENCHMARK_INPUTS_DIR);
const shouldGenerate = process.argv.includes(GENERATE_FLAG);
const shouldPrintCsv = process.argv.includes(CSV_FLAG);

const summaryLines: string[] = [];

const summaryOut = (msg: string) => {
  console.error(msg);
  summaryLines.push(msg);
};

summaryOut(
  `Benchmark run: items=${BENCHMARK_ITEMS.length} generate=${shouldGenerate} csv=${shouldPrintCsv} concurrency=${CONCURRENCY}`
);

const generatedResults = shouldGenerate ? await generateOutputs(BENCHMARK_ITEMS, CONCURRENCY) : [];
const rows = buildRows(BENCHMARK_ITEMS, generatedResults);

printReport(rows, summaryLines, shouldPrintCsv);

// In CI, write summary to file for job summary and artifact (workflow doesn't capture stderr)
if (process.env.GITHUB_ACTIONS === "true") {
  const { writeFileSync } = await import("node:fs");
  writeFileSync(join(process.cwd(), "summary.txt"), summaryLines.join("\n"), "utf-8");
}
