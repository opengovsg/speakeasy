# Benchmark inputs

One markdown file per sample. The **filename** (without `.md`) is the sample id. Files live in subfolders (e.g. `gogreen/1.md`, `mof/2.md`).

- **Input only**: Put the input text in the file. The whole file is treated as input.
- **Input + output**: Use sections so the script can score both:
  - `## Input` – original text
  - `## Output` – improved text (e.g. from the API)

To generate output from the improve pipeline (same as `/api/generate-improved`) instead of using file output, run the benchmark with `--generate`. Requires `PAIR_FOUNDRY_API_KEY`. Requests run concurrently. Use `--concurrency=N` to set the concurrency (e.g. `--concurrency=5`); if omitted, defaults to 8× CPU cores (capped at 16×).

To output CSV (for piping / artifacts), pass `--csv` (e.g. `bun run benchmark -- --csv`).

Example with output:

```markdown
## Input

The implementation of comprehensive regulatory frameworks...

## Output

We put in place clear rules. Countries work together so standards match.
```
