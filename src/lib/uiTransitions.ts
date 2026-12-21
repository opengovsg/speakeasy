export type PresenceState = "closed" | "entering" | "open" | "exiting";

export type PresenceEvent = "OPEN" | "CLOSE" | "ENTERED" | "EXITED";

export type DialogState = "unmounted" | "closed" | "open";

export type DialogEvent = "OPEN" | "CLOSE";

export type CopyState = "idle" | "copied";

export type CopyEvent = "COPY" | "CLEAR";

export const PRESENCE_INITIAL: PresenceState = "closed";
export const DIALOG_INITIAL: DialogState = "unmounted";
export const COPY_INITIAL: CopyState = "idle";

export const presenceTransitions: Record<
  PresenceState,
  Partial<Record<PresenceEvent, PresenceState>>
> = {
  closed: { OPEN: "entering" },
  entering: { CLOSE: "exiting", ENTERED: "open" },
  exiting: { EXITED: "closed", OPEN: "entering" },
  open: { CLOSE: "exiting" },
};

export const dialogTransitions: Record<DialogState, Partial<Record<DialogEvent, DialogState>>> = {
  closed: { OPEN: "open" },
  open: { CLOSE: "closed" },
  unmounted: { OPEN: "open" },
};

export const copyTransitions: Record<CopyState, Partial<Record<CopyEvent, CopyState>>> = {
  copied: { CLEAR: "idle" },
  idle: { COPY: "copied" },
};

const nextState = <S extends string, E extends string>(
  table: Record<S, Partial<Record<E, S>>>,
  state: S,
  event: E
): S => table[state][event] ?? state;

export const nextPresence = (state: PresenceState, event: PresenceEvent): PresenceState =>
  nextState(presenceTransitions, state, event);

export const nextDialog = (state: DialogState, event: DialogEvent): DialogState =>
  nextState(dialogTransitions, state, event);

export const nextCopy = (state: CopyState, event: CopyEvent): CopyState =>
  nextState(copyTransitions, state, event);
