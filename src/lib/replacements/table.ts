export interface TableColumn {
  alignment: "left" | "right";
}

export function formatTable(rows: string[][], columns: TableColumn[]): string {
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
