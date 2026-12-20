import {
  COPY_INITIAL,
  DIALOG_INITIAL,
  PRESENCE_INITIAL,
  nextCopy,
  nextDialog,
  nextPresence,
} from "./uiTransitions";
import type {
  CopyEvent,
  CopyState,
  DialogEvent,
  DialogState,
  PresenceEvent,
  PresenceState,
} from "./uiTransitions";

let presence: PresenceState = PRESENCE_INITIAL;
let previousPresence: PresenceState = PRESENCE_INITIAL;
let dialog: DialogState = DIALOG_INITIAL;
let dialogMounted = false;
let copy: CopyState = COPY_INITIAL;
let lastCopyEvent: CopyEvent | "none" = "none";

export const sendPresence = (event: PresenceEvent) => {
  previousPresence = presence;
  presence = nextPresence(presence, event);
};

export const sendDialog = (event: DialogEvent) => {
  dialog = nextDialog(dialog, event);

  if (dialog !== "unmounted") {
    dialogMounted = true;
  }
};

export const sendCopy = (event: CopyEvent) => {
  lastCopyEvent = event;
  copy = nextCopy(copy, event);
};

export const openPresenceClosesThroughExit = () =>
  previousPresence !== "open" || presence === "open" || presence === "exiting";

export const dialogNeverUnmountsAfterOpen = () => !dialogMounted || dialog !== "unmounted";

export const copyIdleAfterClear = () => lastCopyEvent !== "CLEAR" || copy === "idle";

export const copyCopiedAfterCopy = () => lastCopyEvent !== "COPY" || copy === "copied";
