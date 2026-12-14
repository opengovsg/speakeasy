import { createMachine } from "xstate";

export const presenceMachine = createMachine({
  id: "presence",
  initial: "closed",
  states: {
    closed: {
      on: { OPEN: "entering" },
    },
    entering: {
      on: {
        CLOSE: "exiting",
        ENTERED: "open",
      },
    },
    exiting: {
      on: {
        EXITED: "closed",
        OPEN: "entering",
      },
    },
    open: {
      on: { CLOSE: "exiting" },
    },
  },
});

export const dialogMachine = createMachine({
  id: "dialog",
  initial: "unmounted",
  states: {
    closed: {
      on: { OPEN: "open" },
    },
    open: {
      on: { CLOSE: "closed" },
    },
    unmounted: {
      on: { OPEN: "open" },
    },
  },
});

export const copyMachine = createMachine({
  id: "copy",
  initial: "idle",
  states: {
    copied: {
      on: { CLEAR: "idle" },
    },
    idle: {
      on: { COPY: "copied" },
    },
  },
});
