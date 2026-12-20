export function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export function formatDelta(delta: number): string {
  const sign = delta >= 0 ? "+" : "";

  return `${sign}${Math.round(delta)}`;
}

/** Escape and quote a CSV field if it contains comma, quote, or newline. */
export function csvEscape(value: string): string {
  const s = value;

  if (/[,"\r\n]/.test(s)) {
    return `"${s.replaceAll('"', '""')}"`;
  }

  return s;
}

export function stats(values: number[]) {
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

export function countPassingByGrade(values: number[], maxGradeInclusive: number): number {
  return values.filter((v) => v <= maxGradeInclusive).length;
}
