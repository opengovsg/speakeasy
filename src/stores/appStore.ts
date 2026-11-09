import { useSyncExternalStore } from "react";
import { createActor } from "xstate";

import { appMachine, screenOf } from "./appMachine";
import type { AppSeed } from "./appMachine";

const appActor = createActor(appMachine);

appActor.start();

const setText = (text: string) => {
  appActor.send({ text, type: "SET_TEXT" });
};

const analyse = () => {
  appActor.send({ type: "ANALYSE" });
};

const back = () => {
  appActor.send({ type: "BACK" });
};

const generate = () => {
  appActor.send({ type: "GENERATE" });
};

const updateImprovedContent = (content: string) => {
  appActor.send({ content, type: "UPDATE_IMPROVED" });
};

export const resetAll = () => {
  appActor.send({ type: "RESET" });
};

export const leaveGeneration = () => {
  appActor.send({ type: "LEAVE" });
};

export const hydrateApp = (seed: AppSeed) => {
  appActor.send({ seed, type: "HYDRATE" });
};

const subscribe = (onStoreChange: () => void) => {
  const subscription = appActor.subscribe(onStoreChange);

  return () => {
    subscription.unsubscribe();
  };
};

const getSnapshot = () => appActor.getSnapshot();

export const useAppStore = () => {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const { context } = snapshot;

  return {
    analyse,
    back,
    changesMade: context.changesMade,
    detectedAcronyms: context.detectedAcronyms,
    detectedLongSentences: context.detectedLongSentences,
    generate,
    improvedMetrics: context.improvedMetrics,
    improvedVersion: context.improvedVersion,
    isGenerating: snapshot.matches("generating"),
    metrics: context.metrics,
    originalText: context.originalText,
    replacements: context.replacements,
    resetAll,
    setText,
    text: context.text,
    updateImprovedContent,
    viewStep: screenOf(snapshot),
  };
};
