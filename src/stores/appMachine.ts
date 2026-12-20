import { Result, Schema } from "effect";
import sanitizeHtml from "sanitize-html";
import { assign, fromPromise, setup } from "xstate";

import { generateImprovedText } from "../hooks/useGenerateImproved";
import { handleApiError } from "../lib/apiErrors";
import type { ChangeType } from "../lib/changeTypes";
import { convertTextToHTML } from "../lib/htmlUtils";
import { SANITIZE_HTML_DISPLAY_OPTIONS } from "../lib/sanitizeHtmlConfig";
import { errorInstanceSchema, improvedOutputSchema } from "../lib/schema";
import { sileo } from "../lib/toast";
import type { Replacement } from "../lib/types";
import { calculateReadability, runAnalysis } from "../utils/textAnalysis";
import type { ReadabilityMetrics } from "../utils/textAnalysis";

type ViewStep = "default" | "analyzed" | "improved";

export interface AppSeed {
  viewStep?: ViewStep;
  text?: string;
  originalText?: string;
  metrics?: ReadabilityMetrics | null;
  improvedVersion?: string;
  improvedMetrics?: ReadabilityMetrics | null;
  changesMade?: ChangeType[];
  replacements?: Replacement[];
  detectedAcronyms?: string[];
  detectedLongSentences?: string[];
}

interface AppContext {
  text: string;
  submittedText: string;
  originalText: string;
  metrics: ReadabilityMetrics | null;
  improvedVersion: string;
  improvedMetrics: ReadabilityMetrics | null;
  changesMade: ChangeType[];
  replacements: Replacement[];
  detectedAcronyms: string[];
  detectedLongSentences: string[];
}

type AppEvent =
  | { type: "SET_TEXT"; text: string }
  | { type: "ANALYSE" }
  | { type: "BACK" }
  | { type: "GENERATE" }
  | { type: "LEAVE" }
  | { type: "UPDATE_IMPROVED"; content: string }
  | { type: "RESET" }
  | { type: "HYDRATE"; seed: AppSeed };

const emptyContext = (): AppContext => ({
  changesMade: [],
  detectedAcronyms: [],
  detectedLongSentences: [],
  improvedMetrics: null,
  improvedVersion: "",
  metrics: null,
  originalText: "",
  replacements: [],
  submittedText: "",
  text: "",
});

const stripped = (value: string) =>
  sanitizeHtml(value, { allowedAttributes: {}, allowedTags: [] }).trim();

export const hasDraftText = (value: string) => stripped(value).length > 0;

const analysisOf = (text: string) => {
  const result = runAnalysis(text);

  return {
    detectedAcronyms: result.detectedAcronyms,
    detectedLongSentences: result.detectedLongSentences,
    metrics: result.metrics,
    text,
  };
};

const contextFromSeed = (seed: AppSeed): AppContext => ({
  ...emptyContext(),
  changesMade: seed.changesMade ?? [],
  detectedAcronyms: seed.detectedAcronyms ?? [],
  detectedLongSentences: seed.detectedLongSentences ?? [],
  improvedMetrics: seed.improvedMetrics === undefined ? null : seed.improvedMetrics,
  improvedVersion: seed.improvedVersion ?? "",
  metrics: seed.metrics === undefined ? null : seed.metrics,
  originalText: seed.originalText ?? "",
  replacements: seed.replacements ?? [],
  submittedText: seed.originalText ?? "",
  text: seed.text ?? "",
});

const uniqueChanges = (changes: readonly ChangeType[]): ChangeType[] => {
  const seen = new Set<ChangeType>();
  const unique: ChangeType[] = [];

  for (const change of changes) {
    if (seen.has(change)) {
      continue;
    }

    seen.add(change);
    unique.push(change);
  }

  return unique;
};

const improvedHtml = (raw: string) => {
  const sanitized = sanitizeHtml(raw, SANITIZE_HTML_DISPLAY_OPTIONS);

  if (!sanitized.includes("<p>") && !sanitized.includes("<h")) {
    return convertTextToHTML(sanitized);
  }

  return sanitized;
};

const doneEventSchema = Schema.Struct({
  output: improvedOutputSchema,
});

const failureEventSchema = Schema.Struct({
  error: errorInstanceSchema,
});

const decodeDone = Schema.decodeUnknownResult(doneEventSchema);

const decodeFailure = Schema.decodeUnknownResult(failureEventSchema);

const toast = (title: string) => {
  sileo.error({ title });
};

// Aborts never reach here: the isAbort guard routes them away from notifyFailure.
const reportFailure = (error: Error) => {
  if (error.name === "SchemaError") {
    toast("We couldn't read the improved text. Please try again.");

    return;
  }

  handleApiError(error, {
    tooLarge: "Your text is too long. Please shorten it and try again.",
  });
};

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

      const { output } = parsed.success;

      const improvedVersion = improvedHtml(output.improvedText);

      return {
        changesMade: uniqueChanges(output.changesMade),
        improvedMetrics: calculateReadability(improvedVersion),
        improvedVersion,
        originalText: context.submittedText,
        replacements: output.replacements,
        text: context.submittedText,
      };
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
  guards: {
    hasDraft: ({ context }) => hasDraftText(context.text),
    improvedIsEmpty: ({ event }) => {
      const parsed = decodeDone(event);

      return Result.isSuccess(parsed) && !hasDraftText(parsed.success.output.improvedText);
    },
    isAbort: ({ event }) => {
      const parsed = decodeFailure(event);

      return Result.isSuccess(parsed) && parsed.success.error.name === "AbortError";
    },
    outputIsUnreadable: ({ event }) => Result.isFailure(decodeDone(event)),
    seedIsAnalyzed: ({ event }) =>
      event.type === "HYDRATE" &&
      event.seed.viewStep === "analyzed" &&
      hasDraftText(event.seed.text ?? ""),
    seedIsImproved: ({ event }) => event.type === "HYDRATE" && event.seed.viewStep === "improved",
    textIsEmpty: ({ event }) => event.type === "SET_TEXT" && !hasDraftText(event.text),
  },
  types: {
    // SAFETY: XState setup() uses this value only as the context type carrier.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- required by setup(); config is checked against AppContext
    context: {} as AppContext,
    // SAFETY: XState setup() uses this value only as the event type carrier.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- required by setup(); config is checked against AppEvent
    events: {} as AppEvent,
  },
}).createMachine({
  context: emptyContext(),
  id: "app",
  initial: "default",
  on: {
    HYDRATE: [
      { actions: "replaceContext", guard: "seedIsImproved", target: ".improved" },
      { actions: "replaceContext", guard: "seedIsAnalyzed", target: ".analyzed" },
      { actions: "replaceContext", target: ".default" },
    ],
    RESET: { actions: "resetContext", target: ".default" },
  },
  states: {
    analyzed: {
      entry: "ensureAnalysis",
      on: {
        BACK: { actions: "clearAnalysis", target: "default" },
        // Every way into "analyzed" needs draft text and ensureAnalysis fills metrics, so no guard.
        GENERATE: { actions: "rememberSubmission", target: "generating" },
        SET_TEXT: [
          { actions: "clearDraft", guard: "textIsEmpty", target: "default" },
          { actions: "analyseEventText" },
        ],
      },
    },
    default: {
      on: {
        ANALYSE: { actions: "analyseCurrent", guard: "hasDraft", target: "analyzed" },
        SET_TEXT: { actions: "setDraft" },
      },
    },
    generating: {
      invoke: {
        input: ({ context }) => ({ htmlText: context.submittedText }),
        onDone: [
          { actions: "notifyUnreadable", guard: "outputIsUnreadable", target: "analyzed" },
          { actions: "notifyEmpty", guard: "improvedIsEmpty", target: "analyzed" },
          { actions: "commitImproved", target: "improved" },
        ],
        onError: [
          { guard: "isAbort", target: "analyzed" },
          { actions: "notifyFailure", target: "analyzed" },
        ],
        src: "generateImproved",
      },
      on: {
        LEAVE: { target: "analyzed" },
      },
    },
    improved: {
      on: {
        UPDATE_IMPROVED: { actions: "editImproved" },
      },
    },
  },
});

export const screenOf = (snapshot: {
  matches: (value: ViewStep | "generating") => boolean;
}): ViewStep => {
  if (snapshot.matches("improved")) {
    return "improved";
  }

  if (snapshot.matches("default")) {
    return "default";
  }

  return "analyzed";
};
