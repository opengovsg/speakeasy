import { afterEach, describe, expect, test } from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, createElement, StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";

import { dialogMachine } from "../lib/uiMachine";
import { useActor } from "./useActor";

GlobalRegistrator.register();

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const roots: { unmount: () => void }[] = [];

afterEach(() => {
  for (const root of roots) {
    root.unmount();
  }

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
});
