import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface BenchmarkItem {
  id: string;
  input: string;
  output?: string;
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

export function loadBenchmarkItems(inputsDir: string): BenchmarkItem[] {
  const files = findBenchmarkFiles(inputsDir);

  return files.map((relPath) => {
    const id = relPath.replace(/\.md$/i, "");
    const fullPath = join(inputsDir, relPath);
    const content = readFileSync(fullPath, "utf-8");
    const { input, output } = parseMarkdownFile(content);

    return { id, input, output };
  });
}
