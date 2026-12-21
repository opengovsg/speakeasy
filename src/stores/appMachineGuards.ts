import { Result } from "effect";

import { decodeDone, decodeFailure, hasDraftText } from "./appMachineHelpers";
import { analyse, hydrate, initialAppScreen, setDraft } from "./appScreenProtocol";
import type { Draft } from "./appScreenProtocol";

const draftOf = (text: string): Draft => (hasDraftText(text) ? "present" : "empty");

const analyzed = analyse(setDraft(initialAppScreen(), "present"));

export const appMachineGuards = {
  hasDraft: ({ context }: { context: { text: string } }) =>
    analyse(setDraft(initialAppScreen(), draftOf(context.text))).screen === "analyzed",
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
    hydrate(initialAppScreen(), {
      draft: draftOf(event.seed?.text ?? ""),
      view: event.seed?.viewStep === "analyzed" ? "analyzed" : "default",
    }).screen === "analyzed",
  seedIsImproved: ({ event }: { event: { type: string; seed?: { viewStep?: string } } }) =>
    event.type === "HYDRATE" &&
    hydrate(initialAppScreen(), {
      draft: "present",
      view: event.seed?.viewStep === "improved" ? "improved" : "default",
    }).screen === "improved",
  textIsEmpty: ({ event }: { event: { type: string; text?: string } }) =>
    event.type === "SET_TEXT" && setDraft(analyzed, draftOf(event.text ?? "")).screen === "default",
};
