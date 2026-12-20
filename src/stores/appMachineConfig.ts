import { emptyContext } from "./appMachineHelpers";

export const appMachineConfig = {
  context: emptyContext(),
  id: "app",
  initial: "default" as const,
  on: {
    HYDRATE: [
      {
        actions: "replaceContext" as const,
        guard: "seedIsImproved" as const,
        target: ".improved" as const,
      },
      {
        actions: "replaceContext" as const,
        guard: "seedIsAnalyzed" as const,
        target: ".analyzed" as const,
      },
      { actions: "replaceContext" as const, target: ".default" as const },
    ],
    RESET: { actions: "resetContext" as const, target: ".default" as const },
  },
  states: {
    analyzed: {
      entry: "ensureAnalysis" as const,
      on: {
        BACK: { actions: "clearAnalysis" as const, target: "default" as const },
        // Every way into "analyzed" needs draft text and ensureAnalysis fills metrics, so no guard.
        GENERATE: { actions: "rememberSubmission" as const, target: "generating" as const },
        SET_TEXT: [
          {
            actions: "clearDraft" as const,
            guard: "textIsEmpty" as const,
            target: "default" as const,
          },
          { actions: "analyseEventText" as const },
        ],
      },
    },
    default: {
      on: {
        ANALYSE: {
          actions: "analyseCurrent" as const,
          guard: "hasDraft" as const,
          target: "analyzed" as const,
        },
        SET_TEXT: { actions: "setDraft" as const },
      },
    },
    generating: {
      invoke: {
        input: ({ context }: { context: { submittedText: string } }) => ({
          htmlText: context.submittedText,
        }),
        onDone: [
          {
            actions: "notifyUnreadable" as const,
            guard: "outputIsUnreadable" as const,
            target: "analyzed" as const,
          },
          {
            actions: "notifyEmpty" as const,
            guard: "improvedIsEmpty" as const,
            target: "analyzed" as const,
          },
          { actions: "commitImproved" as const, target: "improved" as const },
        ],
        onError: [
          { guard: "isAbort" as const, target: "analyzed" as const },
          { actions: "notifyFailure" as const, target: "analyzed" as const },
        ],
        src: "generateImproved" as const,
      },
      on: {
        LEAVE: { target: "analyzed" as const },
      },
    },
    improved: {
      on: {
        UPDATE_IMPROVED: { actions: "editImproved" as const },
      },
    },
  },
};
