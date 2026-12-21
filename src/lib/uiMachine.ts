import { createMachine } from "xstate";

import {
  COPY_INITIAL,
  DIALOG_INITIAL,
  PRESENCE_INITIAL,
  copyTransitions,
  dialogTransitions,
  presenceTransitions,
} from "./uiTransitions";

export const presenceMachine = createMachine({
  id: "presence",
  initial: PRESENCE_INITIAL,
  states: {
    closed: { on: presenceTransitions.closed },
    entering: { on: presenceTransitions.entering },
    exiting: { on: presenceTransitions.exiting },
    open: { on: presenceTransitions.open },
  },
});

export const dialogMachine = createMachine({
  id: "dialog",
  initial: DIALOG_INITIAL,
  states: {
    closed: { on: dialogTransitions.closed },
    open: { on: dialogTransitions.open },
    unmounted: { on: dialogTransitions.unmounted },
  },
});

export const copyMachine = createMachine({
  id: "copy",
  initial: COPY_INITIAL,
  states: {
    copied: { on: copyTransitions.copied },
    idle: { on: copyTransitions.idle },
  },
});
