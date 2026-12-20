import { spawnSync } from "node:child_process";
import path from "node:path";

const SUCCESS = "Model checking completed. No error has been found.";
const DISTINCT_STATES = /(?<count>\d+) distinct states found/u;

export const findTlaModels = (cwd: string): string[] => {
  const models: string[] = [];

  for (const file of new Bun.Glob("**/*.tla.ts").scanSync({ cwd, onlyFiles: true })) {
    if (!file.includes("node_modules")) {
      models.push(file);
    }
  }

  return models.toSorted();
};

export const assessTlaRun = (file: string, status: number | null, output: string): string[] => {
  const problems: string[] = [];

  if (status !== 0) {
    problems.push(`${file}: tla exited ${status}`);
  }

  if (!output.includes(SUCCESS)) {
    problems.push(`${file}: missing success line`);
  }

  if (output.includes("tla-ts calls no ")) {
    problems.push(`${file}: skipped an export`);
  }

  if (output.includes("tla-ts checks ")) {
    problems.push(`${file}: incomplete export coverage`);
  }

  const distinct = DISTINCT_STATES.exec(output);

  if (distinct === null) {
    problems.push(`${file}: missing distinct state count`);
  } else if (Number(distinct.groups?.count) === 0) {
    problems.push(`${file}: 0 distinct states`);
  }

  return problems;
};

const runTla = (cwd: string, file: string) => {
  const result = spawnSync(
    "node",
    [path.resolve(cwd, "node_modules/tla/dist/cli.js"), file, "-noGenerateSpecTE"],
    {
      cwd,
      encoding: "utf-8",
    }
  );

  return {
    output: `${result.stdout}${result.stderr}`,
    status: result.status,
  };
};

export const checkTlaModels = (cwd: string, files: readonly string[]): number => {
  const models = files.length > 0 ? [...files] : findTlaModels(cwd);

  if (models.length === 0) {
    console.error("No .tla.ts models found.");

    return 1;
  }

  const problems: string[] = [];

  for (const file of models) {
    const run = runTla(cwd, file);
    process.stdout.write(run.output);

    if (!run.output.endsWith("\n")) {
      process.stdout.write("\n");
    }

    problems.push(...assessTlaRun(file, run.status, run.output));
  }

  if (problems.length > 0) {
    console.error(`TLA-ts check failed:\n  ${problems.join("\n  ")}`);

    return 1;
  }

  console.log(`Checked ${models.length} TLA-ts model${models.length === 1 ? "" : "s"}.`);

  return 0;
};

if (import.meta.main) {
  process.exit(checkTlaModels(process.cwd(), process.argv.slice(2)));
}
