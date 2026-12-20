import { Result } from "effect";
import { assign, fromPromise, setup } from "xstate";

import { generateImprovedText } from "../hooks/useGenerateImproved";
import { calculateReadability } from "../utils/textAnalysis";
import { appMachineConfig } from "./appMachineConfig";
import { appMachineGuards } from "./appMachineGuards";
import {
  analysisOf,
  contextFromSeed,
  decodeDone,
  decodeFailure,
  emptyContext,
  hasDraftText,
  improvedCommit,
} from "./appMachineHelpers";
import { reportFailure, toast } from "./appMachineNotify";
import type { AppContext, AppEvent } from "./appMachineTypes";

export type { AppSeed } from "./appMachineTypes";

export { hasDraftText } from "./appMachineHelpers";

export { screenOf } from "./appMachineScreen";

export const appMachine = setup({
  actions: {
    analyseCurrent: assign(({ context }) => analysisOf(context.text)),
    analyseEventText: assign(({ event }) => {
      if (event.type !== "SET_TEXT") {
        return {};
      }

      return analysisOf(event.text);
    }),
    clearAnalysis: assign({
      detectedAcronyms: [],
      detectedLongSentences: [],
      metrics: null,
    }),
    clearDraft: assign(({ event }) => ({
      detectedAcronyms: [],
      detectedLongSentences: [],
      metrics: null,
      text: event.type === "SET_TEXT" ? event.text : "",
    })),
    commitImproved: assign(({ context, event }) => {
      const parsed = decodeDone(event);

      if (Result.isFailure(parsed)) {
        return {};
      }

      return improvedCommit(context.submittedText, parsed.success.output);
    }),
    editImproved: assign(({ event }) => {
      if (event.type !== "UPDATE_IMPROVED") {
        return {};
      }

      return {
        changesMade: [],
        improvedMetrics: calculateReadability(event.content),
        improvedVersion: event.content,
        replacements: [],
      };
    }),
    ensureAnalysis: assign(({ context }) => {
      if (context.metrics !== null || !hasDraftText(context.text)) {
        return {};
      }

      return analysisOf(context.text);
    }),
    notifyEmpty: () => {
      toast("The improved text came back empty. Please try again.");
    },
    notifyFailure: ({ event }) => {
      const parsed = decodeFailure(event);

      if (Result.isFailure(parsed)) {
        toast("Something went wrong. Please try again.");

        return;
      }

      reportFailure(parsed.success.error);
    },
    notifyUnreadable: () => {
      toast("We couldn't read the improved text. Please try again.");
    },
    rememberSubmission: assign({
      submittedText: ({ context }) => context.text,
    }),
    replaceContext: assign(({ event }) => {
      if (event.type !== "HYDRATE") {
        return {};
      }

      return contextFromSeed(event.seed);
    }),
    resetContext: assign(() => emptyContext()),
    setDraft: assign(({ event }) => ({
      detectedAcronyms: [],
      detectedLongSentences: [],
      metrics: null,
      text: event.type === "SET_TEXT" ? event.text : "",
    })),
  },
  actors: {
    generateImproved: fromPromise(
      async ({ input, signal }: { input: { htmlText: string }; signal: AbortSignal }) =>
        await generateImprovedText(input, signal)
    ),
  },
  guards: appMachineGuards,
  types: {
    // SAFETY: XState setup() uses this value only as the context type carrier.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- required by setup(); config is checked against AppContext
    context: {} as AppContext,
    // SAFETY: XState setup() uses this value only as the event type carrier.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- required by setup(); config is checked against AppEvent
    events: {} as AppEvent,
  },
}).createMachine(appMachineConfig);
