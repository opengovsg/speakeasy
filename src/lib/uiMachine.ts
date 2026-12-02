export type PresenceState = "closed" | "entering" | "open" | "exiting";

export type PresenceEvent = "open" | "close" | "entered" | "exited";

export type DialogState = "unmounted" | "open" | "closed";

export type DialogEvent = "open" | "close";

export type CopyState = "idle" | "copied";

export type CopyEvent = "copy" | "clear";

export function stepPresence(state: PresenceState, event: PresenceEvent): PresenceState {
  switch (state) {
    case "closed": {
      return event === "open" ? "entering" : state;
    }

    case "entering": {
      if (event === "entered") {
        return "open";
      }

      if (event === "close") {
        return "exiting";
      }

      return state;
    }

    case "open": {
      return event === "close" ? "exiting" : state;
    }

    case "exiting": {
      if (event === "exited") {
        return "closed";
      }

      if (event === "open") {
        return "entering";
      }

      return state;
    }

    default: {
      const _exhaustive: never = state;

      return _exhaustive;
    }
  }
}

export function stepDialog(state: DialogState, event: DialogEvent): DialogState {
  switch (state) {
    case "unmounted": {
      return event === "open" ? "open" : state;
    }

    case "open": {
      return event === "close" ? "closed" : state;
    }

    case "closed": {
      return event === "open" ? "open" : state;
    }

    default: {
      const _exhaustive: never = state;

      return _exhaustive;
    }
  }
}

export function stepCopy(state: CopyState, event: CopyEvent): CopyState {
  switch (state) {
    case "idle": {
      return event === "copy" ? "copied" : state;
    }

    case "copied": {
      return event === "clear" ? "idle" : state;
    }

    default: {
      const _exhaustive: never = state;

      return _exhaustive;
    }
  }
}
