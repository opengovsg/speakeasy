import { Result } from "effect";

import { decodeDone, decodeFailure, hasDraftText } from "./appMachineHelpers";

export const appMachineGuards = {
  hasDraft: ({ context }: { context: { text: string } }) => hasDraftText(context.text),
  improvedIsEmpty: ({ event }: { event: unknown }) => {
    const parsed = decodeDone(event);

    return Result.isSuccess(parsed) && !hasDraftText(parsed.success.output.improvedText);
  },
  isAbort: ({ event }: { event: unknown }) => {
    const parsed = decodeFailure(event);

    return Result.isSuccess(parsed) && parsed.success.error.name === "AbortError";
  },
  outputIsUnreadable: ({ event }: { event: unknown }) => Result.isFailure(decodeDone(event)),
  seedIsAnalyzed: ({
    event,
  }: {
    event: { type: string; seed?: { viewStep?: string; text?: string } };
  }) =>
    event.type === "HYDRATE" &&
    event.seed?.viewStep === "analyzed" &&
    hasDraftText(event.seed.text ?? ""),
  seedIsImproved: ({ event }: { event: { type: string; seed?: { viewStep?: string } } }) =>
    event.type === "HYDRATE" && event.seed?.viewStep === "improved",
  textIsEmpty: ({ event }: { event: { type: string; text?: string } }) =>
    event.type === "SET_TEXT" && !hasDraftText(event.text ?? ""),
};
