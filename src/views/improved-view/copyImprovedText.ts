import { Data, Effect, Result } from "effect";

import { sileo } from "../../lib/toast";

class ClipboardCopyError extends Data.TaggedError("ClipboardCopyError")<{
  readonly cause: unknown;
}> {}

const copyImprovedText = (improvedVersion: string) =>
  Effect.gen(function* copyImproved() {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = improvedVersion;
    const plainText = tempDiv.textContent;
    const htmlForClipboard = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${improvedVersion}</body></html>`;
    const supportsRichClipboard = "clipboard" in navigator && typeof ClipboardItem !== "undefined";

    if (!supportsRichClipboard) {
      yield* Effect.tryPromise({
        catch: (cause) => new ClipboardCopyError({ cause }),
        try: async () => {
          await navigator.clipboard.writeText(plainText);
        },
      });

      return;
    }

    const htmlBlob = new Blob([htmlForClipboard], { type: "text/html" });
    const textBlob = new Blob([plainText], { type: "text/plain" });

    yield* Effect.tryPromise({
      catch: (cause) => new ClipboardCopyError({ cause }),
      try: async () => {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": htmlBlob,
            "text/plain": textBlob,
          }),
        ]);
      },
    });
  });

export const copyImprovedTextReport = (improvedVersion: string, markCopied: () => void) =>
  Effect.gen(function* reportCopied() {
    const copied = yield* Effect.result(copyImprovedText(improvedVersion));

    if (Result.isFailure(copied)) {
      console.error("Failed to copy:", copied.failure.cause);
      sileo.error({
        description: "Please try selecting and copying manually.",
        title: "Failed to copy to clipboard.",
      });

      return;
    }

    markCopied();
  });
