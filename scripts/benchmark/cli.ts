import { availableParallelism, cpus } from "node:os";

const CONCURRENCY_FLAG = "--concurrency=";

export const GENERATE_FLAG = "--generate";
export const CSV_FLAG = "--csv";

export function parseConcurrency(): number {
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
