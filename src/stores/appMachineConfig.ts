import { emptyContext } from "./appMachineHelpers";
import {
  analyse,
  back,
  generate,
  hydrate,
  initialAppScreen,
  leave,
  reset,
  setDraft,
  settle,
} from "./appScreenProtocol";

const editor = initialAppScreen();
const analyzed = analyse(setDraft(editor, "present"));
const generating = generate(analyzed);
const dot = (screen: string) => `.${screen}` as const;

export const appMachineConfig = {
  context: emptyContext(),
  id: "app",
  initial: "default" as const,
  on: {
    HYDRATE: [
      {
        actions: "replaceContext" as const,
        guard: "seedIsImproved" as const,
        target: dot(hydrate(editor, { draft: "present", view: "improved" }).screen),
      },
      {
        actions: "replaceContext" as const,
        guard: "seedIsAnalyzed" as const,
        target: dot(hydrate(editor, { draft: "present", view: "analyzed" }).screen),
      },
      {
        actions: "replaceContext" as const,
        target: dot(hydrate(editor, { draft: "empty", view: "default" }).screen),
      },
    ],
    RESET: { actions: "resetContext" as const, target: dot(reset(editor).screen) },
  },
  states: {
    analyzed: {
      entry: "ensureAnalysis" as const,
      on: {
        BACK: { actions: "clearAnalysis" as const, target: back(analyzed).screen },
        // Every way into "analyzed" needs draft text and ensureAnalysis fills metrics, so no guard.
        GENERATE: { actions: "rememberSubmission" as const, target: generate(analyzed).screen },
        SET_TEXT: [
          {
            actions: "clearDraft" as const,
            guard: "textIsEmpty" as const,
            target: setDraft(analyzed, "empty").screen,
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
          target: analyse(setDraft(editor, "present")).screen,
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
            target: settle(generating, "unreadable").screen,
          },
          {
            actions: "notifyEmpty" as const,
            guard: "improvedIsEmpty" as const,
            target: settle(generating, "empty").screen,
          },
          { actions: "commitImproved" as const, target: settle(generating, "ok").screen },
        ],
        onError: [
          { guard: "isAbort" as const, target: settle(generating, "abort").screen },
          { actions: "notifyFailure" as const, target: settle(generating, "error").screen },
        ],
        src: "generateImproved" as const,
      },
      on: {
        LEAVE: { target: leave(generating).screen },
      },
    },
    improved: {
      on: {
        UPDATE_IMPROVED: { actions: "editImproved" as const },
      },
    },
  },
};
