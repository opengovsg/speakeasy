export type Screen = "default" | "analyzed" | "generating" | "improved";

export type Draft = "empty" | "present";

export type Submitted = "none" | Draft;

export type GenerateResult = "ok" | "empty" | "unreadable" | "abort" | "error";

export type HydrateView = "default" | "analyzed" | "improved";

export interface AppScreenState {
  readonly draft: Draft;
  readonly improved: boolean;
  readonly metrics: boolean;
  readonly pending: boolean;
  readonly screen: Screen;
  readonly submitted: Submitted;
}

export interface HydrateSeed {
  readonly draft: Draft;
  readonly view: HydrateView;
}

export const initialAppScreen = (): AppScreenState => ({
  draft: "empty",
  improved: false,
  metrics: false,
  pending: false,
  screen: "default",
  submitted: "none",
});

export const setDraft = (state: AppScreenState, draft: Draft): AppScreenState => {
  if (state.screen === "generating" || state.screen === "improved") {
    return state;
  }

  if (state.screen === "analyzed" && draft === "empty") {
    return { ...state, draft, metrics: false, screen: "default" };
  }

  if (state.screen === "analyzed") {
    return { ...state, draft, metrics: true };
  }

  return { ...state, draft, metrics: false };
};

export const analyse = (state: AppScreenState): AppScreenState => {
  if (state.screen !== "default" || state.draft === "empty") {
    return state;
  }

  return { ...state, metrics: true, screen: "analyzed" };
};

export const back = (state: AppScreenState): AppScreenState => {
  if (state.screen !== "analyzed") {
    return state;
  }

  return { ...state, metrics: false, screen: "default" };
};

export const generate = (state: AppScreenState): AppScreenState => {
  if (state.screen !== "analyzed") {
    return state;
  }

  return { ...state, pending: true, screen: "generating", submitted: state.draft };
};

export const leave = (state: AppScreenState): AppScreenState => {
  if (state.screen !== "generating") {
    return state;
  }

  return { ...state, pending: false, screen: "analyzed" };
};

export const settle = (state: AppScreenState, result: GenerateResult): AppScreenState => {
  if (state.screen !== "generating" || !state.pending) {
    return state;
  }

  if (result === "ok") {
    return { ...state, improved: true, pending: false, screen: "improved" };
  }

  return { ...state, improved: false, pending: false, screen: "analyzed" };
};

export const editImproved = (state: AppScreenState): AppScreenState => state;

export const reset = (_state: AppScreenState): AppScreenState => initialAppScreen();

export const hydrate = (_state: AppScreenState, seed: HydrateSeed): AppScreenState => {
  if (seed.view === "improved") {
    return {
      draft: seed.draft,
      improved: true,
      metrics: seed.draft === "present",
      pending: false,
      screen: "improved",
      submitted: seed.draft,
    };
  }

  if (seed.view === "analyzed" && seed.draft === "present") {
    return {
      draft: "present",
      improved: false,
      metrics: true,
      pending: false,
      screen: "analyzed",
      submitted: "none",
    };
  }

  return { ...initialAppScreen(), draft: seed.draft };
};

export const appScreenInvariantsHold = (state: AppScreenState): boolean => {
  if (state.screen === "analyzed" && (!state.metrics || state.draft === "empty")) {
    return false;
  }

  if (state.screen === "generating" && (!state.pending || state.submitted !== "present")) {
    return false;
  }

  if (state.screen === "improved" && !state.improved) {
    return false;
  }

  if (state.screen === "default" && state.metrics) {
    return false;
  }

  if (state.pending && state.screen !== "generating") {
    return false;
  }

  return true;
};
