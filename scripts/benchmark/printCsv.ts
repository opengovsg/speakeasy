import type { Row } from "./buildRows";
import { csvEscape, formatDelta, round } from "./stats";

export function printCsv(rows: Row[]) {
  const hasOutputs = rows.some((r) => r.outputReadingEase != null);
  const hasErrors = rows.some((r) => r.error != null && r.error !== "");
  const hasLatency = rows.some((r) => r.latencyMs != null);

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
