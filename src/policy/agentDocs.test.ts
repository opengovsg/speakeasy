import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dir, "../..");

/** Folder paths that must not come back. Git history is the archive. */
const BANNED_DIRS = new Set([
  ".cursor/plans",
  "archive",
  "archives",
  "docs/archive",
  "docs/archives",
  "docs/plans",
  "docs/superpowers",
  "plans",
]);

const INSTRUCTION_ROOTS = [".agents", ".cursor", ".github"];

const INSTRUCTION_FILES = ["AGENTS.md", "CLAUDE.md", "README.md"];

/** Positive instructions to commit living plans. Forbidding them is allowed. */
const PLAN_WRITING =
  /docs\/superpowers|write (?:the|a) plan (?:file|to|in)|append .{0,80} to (?:the )?(?:docs|readme)/iu;

function walk(dir: string): string[] {
  let entries: string[];

  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }

  const found: string[] = [];

  for (const entry of entries) {
    if (entry === "node_modules" || entry === ".git") {
      continue;
    }

    const fullPath = path.join(dir, entry);
    const info = statSync(fullPath);
    found.push(fullPath);

    if (info.isDirectory()) {
      found.push(...walk(fullPath));
    }
  }

  return found;
}

describe("agent doc policy", () => {
  test("plan and archive folders are not in the tree", () => {
    const hits = walk(ROOT)
      .map((fullPath) => path.relative(ROOT, fullPath))
      .filter((relativePath) => {
        const parts = relativePath.split("/");

        return parts.some((_, index) => BANNED_DIRS.has(parts.slice(0, index + 1).join("/")));
      });

    expect(hits).toEqual([]);
  });

  test("instruction files do not tell agents to commit living plans", () => {
    const paths = [
      ...INSTRUCTION_FILES.map((name) => path.join(ROOT, name)),
      ...INSTRUCTION_ROOTS.flatMap((root) => walk(path.join(ROOT, root))),
    ];

    const hits = paths.filter((fullPath) => {
      try {
        return PLAN_WRITING.test(readFileSync(fullPath, "utf-8"));
      } catch {
        return false;
      }
    });

    expect(hits.map((fullPath) => path.relative(ROOT, fullPath))).toEqual([]);
  });
});
