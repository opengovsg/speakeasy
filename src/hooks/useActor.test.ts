// @vitest-environment happy-dom
import { afterEach, describe, expect, test } from "bun:test";

import { act, createElement, StrictMode, useEffect, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import type { Actor } from "xstate";

import { dialogMachine } from "../lib/uiMachine";
import { useActor } from "./useActor";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const roots: { unmount: () => void }[] = [];

const BootOpenProbe = () => {
  const { snapshot } = useActor(dialogMachine, (actor) => {
    actor.send({ type: "OPEN" });
  });

  return createElement("span", null, snapshot.matches("open") ? "open" : "closed");
};

const LayoutSendProbe = () => {
  const { send, snapshot } = useActor(dialogMachine);

  useLayoutEffect(() => {
    send({ type: "OPEN" });
  }, [send]);

  return createElement("span", null, snapshot.matches("open") ? "open" : "closed");
};

afterEach(() => {
  act(() => {
    for (const root of roots) {
      root.unmount();
    }
  });

  roots.length = 0;
  document.body.replaceChildren();
});

describe("useActor", () => {
  test("still accepts events after StrictMode remounts the effect", async () => {
    const container = document.createElement("div");
    document.body.append(container);

    let sendOpen: (() => void) | undefined;

    const Probe = () => {
      const { send, snapshot } = useActor(dialogMachine);

      useEffect(() => {
        sendOpen = () => {
          send({ type: "OPEN" });
        };
      }, [send]);

      return createElement("span", null, snapshot.matches("open") ? "open" : "closed");
    };

    const root = createRoot(container);
    roots.push(root);

    await act(async () => {
      root.render(createElement(StrictMode, null, createElement(Probe)));
      await Promise.resolve();
    });

    await act(async () => {
      sendOpen?.();
      await Promise.resolve();
    });

    expect(container.textContent).toBe("open");
  });

  test("accepts send before the passive remount effect", () => {
    const container = document.createElement("div");
    document.body.append(container);

    const root = createRoot(container);
    roots.push(root);

    act(() => {
      root.render(createElement(LayoutSendProbe));
    });

    expect(container.textContent).toBe("open");
  });

  test("starts the actor before boot so boot events show in the first render", () => {
    // Server rendering skips effects, so only the initial start can apply the event.
    expect(renderToString(createElement(BootOpenProbe))).toBe("<span>open</span>");
  });

  test("ignores send after unmount", async () => {
    const container = document.createElement("div");
    document.body.append(container);

    let sendOpen: (() => void) | undefined;
    let seen = "closed";

    const Probe = () => {
      const { send, snapshot } = useActor(dialogMachine);
      const label = snapshot.matches("open") ? "open" : "closed";

      useEffect(() => {
        sendOpen = () => {
          send({ type: "OPEN" });
        };

        seen = label;
      }, [label, send]);

      return createElement("span", null, label);
    };

    const root = createRoot(container);
    roots.push(root);

    await act(async () => {
      root.render(createElement(Probe));
      await Promise.resolve();
    });

    act(() => {
      root.unmount();
    });

    act(() => {
      sendOpen?.();
    });

    expect(seen).toBe("closed");
  });

  test("stops the actor on unmount", async () => {
    const container = document.createElement("div");
    document.body.append(container);

    let booted: Actor<typeof dialogMachine> | undefined;

    const Probe = () => {
      useActor(dialogMachine, (actor) => {
        booted = actor;
      });

      return null;
    };

    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(Probe));
      await Promise.resolve();
    });

    expect(booted?.getSnapshot().status).toBe("active");

    act(() => {
      root.unmount();
    });

    expect(booted?.getSnapshot().status).toBe("stopped");
  });
});
