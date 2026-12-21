import {
  analyse,
  appScreenInvariantsHold,
  back,
  editImproved,
  generate,
  hydrate,
  initialAppScreen,
  leave,
  reset,
  setDraft,
  settle,
} from "./appScreenProtocol";
import type { AppScreenState, Draft, GenerateResult, HydrateView } from "./appScreenProtocol";

let state: AppScreenState = initialAppScreen();

export const writeDraft = (draft: Draft) => {
  state = setDraft(state, draft);
};

export const analyseDraft = () => {
  state = analyse(state);
};

export const goBack = () => {
  state = back(state);
};

export const startGenerate = () => {
  state = generate(state);
};

export const leaveGenerate = () => {
  state = leave(state);
};

export const finishGenerate = (result: GenerateResult) => {
  state = settle(state, result);
};

export const editImprovedText = () => {
  state = editImproved(state);
};

export const resetScreen = () => {
  state = reset(state);
};

export const hydrateScreen = (draft: Draft, view: HydrateView) => {
  state = hydrate(state, { draft, view });
};

export const screenInvariantsHold = () => appScreenInvariantsHold(state);

export const generatingKeepsSubmittedDraft = () =>
  state.screen !== "generating" || state.submitted === "present";

export const lateSettleCannotCommitAfterLeave = () =>
  state.pending || state.screen !== "analyzed" || !state.improved || state.submitted === "none";
