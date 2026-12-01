import { readdirSync, readFileSync } from "node:fs";
import { availableParallelism, cpus } from "node:os";
import { join } from "node:path";

import { extractPlainText } from "../src/lib/htmlUtils";
import type { GenerateImprovedRequest } from "../src/lib/types";
import {
  calculateReadability,
  getEducationLevel,
  PASSING_MAX_GRADE_LEVEL_SEC1_2,
  PASSING_MAX_GRADE_LEVEL_SEC3_4,
  runAnalysis,
} from "../src/utils/textAnalysis";

const BENCHMARK_INPUTS_DIR = join(import.meta.dir, "benchmark-inputs");
const GENERATE_FLAG = "--generate";
const CSV_FLAG = "--csv";
const CONCURRENCY_FLAG = "--concurrency=";

function parseConcurrency(): number {
  const cpuCount =
    typeof availableParallelism === "function" ? availableParallelism() : cpus().length;

  const max = 16;

  const raw = process.argv.find((a) => a === "--concurrency" || a.startsWith(CONCURRENCY_FLAG));

  if (raw) {
    const value =
      raw === "--concurrency"
        ? process.argv[process.argv.indexOf("--concurrency") + 1]
        : raw.slice(CONCURRENCY_FLAG.length);

    const n = Math.trunc(Number(value));

    if (!Number.isNaN(n) && n >= 1) {
      return Math.min(n, max);
    }
  }

  return Math.min(Math.max(1, 8 * cpuCount), max);
}

const CONCURRENCY = parseConcurrency();

function pLimit(concurrency: number) {
  let active = 0;
  const queue: (() => void)[] = [];

  const next = () => {
    if (active >= concurrency) {
      return;
    }

    const run = queue.shift();

    if (!run) {
      return;
    }

    active += 1;
    run();
  };

  return <T>(fn: () => Promise<T>): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      queue.push(() => {
        fn()
          .then(resolve, reject)
          .finally(() => {
            active -= 1;
            next();
          });
      });
      next();
    });
}

function formatTable(rows: string[][], columns: { alignment: "left" | "right" }[]): string {
  const widths = columns.map((_, index) =>
    Math.max(...rows.map((row) => (row[index] ?? "").length))
  );

  return rows
    .map((row) =>
      row
        .map((cell, index) => {
          const width = widths[index] ?? 0;
          const value = cell ?? "";

          return columns[index]?.alignment === "right"
            ? value.padStart(width)
            : value.padEnd(width);
        })
        .join("  ")
    )
    .join("\n");
}

interface BenchmarkItem {
  id: string;
  input: string;
  output?: string;
}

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

function parseMarkdownFile(content: string): { input: string; output?: string } {
  const hasInputSection = /^##\s+Input\s*$/m.test(content);
  const hasOutputSection = /^##\s+Output\s*$/m.test(content);

  let input = "";
  let output: string | undefined;

  if (hasInputSection) {
    const m = /^##\s+Input\s*\n([\s\S]*?)(?=\n##\s+\w|$)/im.exec(content);
    input = (m?.[1] ?? "").trim();
  }

  if (hasOutputSection) {
    const m = /^##\s+Output\s*\n([\s\S]*?)(?=\n##\s+\w|$)/im.exec(content);
    const out = (m?.[1] ?? "").trim();

    if (out) {
      output = out;
    }
  }

  if (!hasInputSection) {
    input = hasOutputSection ? content.split(/^##\s+Output\s*$/im)[0].trim() : content.trim();
  }

  return { input, output };
}

function findBenchmarkFiles(dir: string, base = ""): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const e of entries) {
    const rel = base ? `${base}/${e.name}` : e.name;

    if (e.isDirectory()) {
      files.push(...findBenchmarkFiles(join(dir, e.name), rel));
    } else if (e.isFile() && e.name.endsWith(".md") && e.name !== "README.md") {
      files.push(rel);
    }
  }

  return files.toSorted();
}

function loadBenchmarkItems(): BenchmarkItem[] {
  const files = findBenchmarkFiles(BENCHMARK_INPUTS_DIR);

  return files.map((relPath) => {
    const id = relPath.replace(/\.md$/i, "");
    const fullPath = join(BENCHMARK_INPUTS_DIR, relPath);
    const content = readFileSync(fullPath, "utf-8");
    const { input, output } = parseMarkdownFile(content);

    return { id, input, output };
  });
}

const BENCHMARK_ITEMS = loadBenchmarkItems();
const shouldGenerate = process.argv.includes(GENERATE_FLAG);
const shouldPrintCsv = process.argv.includes(CSV_FLAG);

// Always log run start (and include it in summary.txt in CI)
const earlySummaryLines: string[] = [];

const earlySummaryOut = (msg: string) => {
  console.error(msg);
  earlySummaryLines.push(msg);
};

earlySummaryOut(
  `Benchmark run: items=${BENCHMARK_ITEMS.length} generate=${shouldGenerate} csv=${shouldPrintCsv} concurrency=${CONCURRENCY}`
);

interface Row {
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

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function formatDelta(delta: number): string {
  const sign = delta >= 0 ? "+" : "";

  return `${sign}${Math.round(delta)}`;
}

/** Escape and quote a CSV field if it contains comma, quote, or newline. */
function csvEscape(value: string): string {
  const s = value;

  if (/[,"\r\n]/.test(s)) {
    return `"${s.replaceAll('"', '""')}"`;
  }

  return s;
}

function stats(values: number[]) {
  if (values.length === 0) {
    return { n: 0, min: 0, max: 0, avg: 0, median: 0 };
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const sorted = [...values].toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;

  return { avg, max, median, min, n: values.length };
}

function countPassingByGrade(values: number[], maxGradeInclusive: number): number {
  return values.filter((v) => v <= maxGradeInclusive).length;
}

/** When --generate: call improve pipeline for items without file output; return id -> improvedText. */
interface GeneratedResult {
  id: string;
  improvedText: string;
  error?: string;
  latencyMs?: number;
}

async function generateOutputs(items: BenchmarkItem[]): Promise<GeneratedResult[]> {
  const toGenerate = items.filter((item) => item.output == null || item.output.trim() === "");

  if (toGenerate.length === 0) {
    return [];
  }

  const summaryOut = (msg: string) => {
    console.error(msg);
  };
  summaryOut(
    `Generating improved text for ${toGenerate.length} inputs (concurrency ${CONCURRENCY})...`
  );

  const { runWithGuardrail } = await import("../src/lib/guardrailRunner");

  const limit = pLimit(CONCURRENCY);

  const results = await Promise.all(
    toGenerate.map(async (item) =>
      limit(async () => {
        // Minimal progress log so long runs don't look hung.
        summaryOut(`  Starting ${item.id}...`);
        const start = Date.now();

        try {
          const request = buildFullRequest(item.input);
          const plainText = extractPlainText(item.input);
          const result = await runWithGuardrail(request, plainText);
          const latencyMs = Date.now() - start;

          return {
            error: undefined as string | undefined,
            id: item.id,
            improvedText: result.improvedText,
            latencyMs,
          };
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          const latencyMs = Date.now() - start;

          return { error: msg, id: item.id, improvedText: "", latencyMs };
        }
      })
    )
  );

  return results;
}

const generatedResults = shouldGenerate ? await generateOutputs(BENCHMARK_ITEMS) : [];
const generatedTextById = new Map(generatedResults.map((r) => [r.id, r.improvedText]));

const generatedErrorById = new Map(
  generatedResults.flatMap((r) => (r.error ? [[r.id, r.error]] : []))
);

const generatedLatencyById = new Map(
  generatedResults.flatMap((r) => (r.latencyMs == null ? [] : [[r.id, r.latencyMs]]))
);

const rows: Row[] = [];

for (const item of BENCHMARK_ITEMS) {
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

const hasOutputs = rows.some((r) => r.outputReadingEase != null);
const hasErrors = rows.some((r) => r.error != null && r.error !== "");
const hasLatency = rows.some((r) => r.latencyMs != null);
const inputREs = rows.map((r) => r.inputReadingEase);
const outputREs = rows.filter((r) => r.outputReadingEase != null).map((r) => r.outputReadingEase!);
const deltas = rows.filter((r) => r.delta != null).map((r) => r.delta!);
const inputGrades = rows.map((r) => r.inputGradeLevel);
const outputGrades = rows.filter((r) => r.outputGradeLevel != null).map((r) => r.outputGradeLevel!);

// Pretty table + summary to stderr (so table appears first when viewing in terminal)
const summaryLines: string[] = [...earlySummaryLines];

const summaryOut = (msg: string) => {
  console.error(msg);
  summaryLines.push(msg);
};

const tableHeader = hasOutputs
  ? [
      [
        "id",
        "before reading level",
        "after reading level",
        "inputRE",
        "outputRE",
        "delta",
        ...(hasLatency ? ["latencyMs"] : []),
        ...(hasErrors ? ["error"] : []),
      ],
    ]
  : [
      [
        "id",
        "before reading level",
        "after reading level",
        "inputRE",
        ...(hasLatency ? ["latencyMs"] : []),
        ...(hasErrors ? ["error"] : []),
      ],
    ];

const tableRows = rows.map((r) => {
  const row: string[] = [
    r.id,
    r.beforeReadingLevel,
    r.afterReadingLevel,
    String(round(r.inputReadingEase)),
  ];

  if (hasOutputs) {
    row.push(
      r.outputReadingEase == null ? "" : String(round(r.outputReadingEase)),
      r.delta == null ? "" : formatDelta(r.delta)
    );
  }

  if (hasLatency) {
    row.push(r.latencyMs != null ? String(r.latencyMs) : "");
  }
  if (hasErrors) {
    row.push(r.error ? r.error.slice(0, 80) : "");
  }
  return row;
});

const tableConfig = {
  columns: [
    { alignment: "left" },
    { alignment: "left" },
    { alignment: "left" },
    { alignment: "right" },
    ...(hasOutputs ? [{ alignment: "right" as const }, { alignment: "right" as const }] : []),
    ...(hasLatency ? [{ alignment: "right" as const }] : []),
    ...(hasErrors ? [{ alignment: "left" as const }] : []),
  ],
};

summaryOut(formatTable([...tableHeader, ...tableRows], tableConfig.columns));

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

// In CI, write summary to file for job summary and artifact (workflow doesn't capture stderr)
if (process.env.GITHUB_ACTIONS === "true") {
  const { writeFileSync } = await import("node:fs");
  writeFileSync(join(process.cwd(), "summary.txt"), summaryLines.join("\n"), "utf-8");
}

// CSV to stdout (for piping / artifacts)
if (shouldPrintCsv) {
  const csvHeader = hasOutputs
    ? `id,before reading level,after reading level,inputRE,outputRE,delta${hasLatency ? ",latencyMs" : ""}${hasErrors ? ",error" : ""}`
    : `id,before reading level,after reading level,inputRE${hasLatency ? ",latencyMs" : ""}${hasErrors ? ",error" : ""}`;

  console.log(csvHeader);

  for (const r of rows) {
    const cells: string[] = [
      csvEscape(r.id),
      csvEscape(r.beforeReadingLevel),
      csvEscape(r.afterReadingLevel),
      String(round(r.inputReadingEase)),
    ];

    if (hasOutputs) {
      cells.push(
        r.outputReadingEase == null ? "" : String(round(r.outputReadingEase)),
        r.delta == null ? "" : formatDelta(r.delta)
      );
    }

    if (hasLatency) {
      cells.push(r.latencyMs != null ? String(r.latencyMs) : "");
    }
    if (hasErrors) {
      cells.push(csvEscape(r.error ?? ""));
    }
    console.log(cells.join(","));
  }
}
