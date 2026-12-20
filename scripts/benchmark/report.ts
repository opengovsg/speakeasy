import { formatTable } from "../../src/lib/replacements/table";
import type { Row } from "./buildRows";
import { printCsv } from "./printCsv";
import { printSummary } from "./printSummary";
import { formatDelta, round } from "./stats";

export function printReport(rows: Row[], summaryLines: string[], shouldPrintCsv: boolean) {
  const hasOutputs = rows.some((r) => r.outputReadingEase != null);
  const hasErrors = rows.some((r) => r.error != null && r.error !== "");
  const hasLatency = rows.some((r) => r.latencyMs != null);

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
  printSummary(rows, summaryOut);

  if (shouldPrintCsv) {
    printCsv(rows);
  }
}
