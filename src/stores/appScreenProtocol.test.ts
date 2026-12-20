import { describe, expect, test } from "bun:test";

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

describe("appScreenProtocol", () => {
  test("starts on the editor with an empty draft and no metrics", () => {
    const state = initialAppScreen();

    expect(state).toEqual({
      draft: "empty",
      improved: false,
      metrics: false,
      pending: false,
      screen: "default",
      submitted: "none",
    });
    expect(appScreenInvariantsHold(state)).toBe(true);
  });

  test("analyse ignores an empty draft and opens analysis for a present draft", () => {
    expect(analyse(initialAppScreen()).screen).toBe("default");

    const analysed = analyse(setDraft(initialAppScreen(), "present"));

    expect(analysed.screen).toBe("analyzed");
    expect(analysed.metrics).toBe(true);
    expect(appScreenInvariantsHold(analysed)).toBe(true);
  });

  test("back clears metrics and keeps the draft", () => {
    const analysed = analyse(setDraft(initialAppScreen(), "present"));
    const editor = back(analysed);

    expect(editor.screen).toBe("default");
    expect(editor.draft).toBe("present");
    expect(editor.metrics).toBe(false);
  });

  test("clearing the draft on analysis returns to the editor", () => {
    const analysed = analyse(setDraft(initialAppScreen(), "present"));
    const cleared = setDraft(analysed, "empty");

    expect(cleared.screen).toBe("default");
    expect(cleared.metrics).toBe(false);
  });

  test("generate records the submitted draft and ignores later edits until settle", () => {
    const generating = generate(analyse(setDraft(initialAppScreen(), "present")));

    expect(generating.screen).toBe("generating");
    expect(generating.pending).toBe(true);
    expect(generating.submitted).toBe("present");
    expect(setDraft(generating, "empty")).toEqual(generating);
  });

  test("a successful settle opens the improved screen", () => {
    const improved = settle(generate(analyse(setDraft(initialAppScreen(), "present"))), "ok");

    expect(improved.screen).toBe("improved");
    expect(improved.improved).toBe(true);
    expect(improved.pending).toBe(false);
  });

  test("empty, unreadable, abort, and error settles stay on analysis", () => {
    const generating = generate(analyse(setDraft(initialAppScreen(), "present")));

    for (const result of ["empty", "unreadable", "abort", "error"] as const) {
      const next = settle(generating, result);

      expect(next.screen).toBe("analyzed");
      expect(next.improved).toBe(false);
      expect(next.pending).toBe(false);
    }
  });

  test("leave cancels generate so a late settle cannot commit", () => {
    const left = leave(generate(analyse(setDraft(initialAppScreen(), "present"))));

    expect(left.screen).toBe("analyzed");
    expect(left.pending).toBe(false);
    expect(settle(left, "ok")).toEqual(left);
  });

  test("hydrating analysis with an empty draft stays on the editor", () => {
    const hydrated = hydrate(initialAppScreen(), { draft: "empty", view: "analyzed" });

    expect(hydrated.screen).toBe("default");
    expect(hydrated.metrics).toBe(false);
  });

  test("reset returns to the initial editor state", () => {
    const improved = settle(generate(analyse(setDraft(initialAppScreen(), "present"))), "ok");

    expect(reset(improved)).toEqual(initialAppScreen());
  });

  test("editing improved text keeps the improved screen", () => {
    const improved = settle(generate(analyse(setDraft(initialAppScreen(), "present"))), "ok");

    expect(editImproved(improved).screen).toBe("improved");
    expect(editImproved(improved).improved).toBe(true);
  });

  test("events that do not apply leave the screen unchanged", () => {
    const editor = initialAppScreen();
    const analysed = analyse(setDraft(editor, "present"));
    const generating = generate(analysed);
    const improved = settle(generating, "ok");

    expect(analyse(analysed)).toEqual(analysed);
    expect(back(editor)).toEqual(editor);
    expect(generate(editor)).toEqual(editor);
    expect(leave(analysed)).toEqual(analysed);
    expect(settle(analysed, "ok")).toEqual(analysed);
    expect(setDraft(generating, "empty")).toEqual(generating);
    expect(setDraft(improved, "empty")).toEqual(improved);
    expect(setDraft(analysed, "present")).toEqual({
      ...analysed,
      draft: "present",
      metrics: true,
    });
    expect(analyse(setDraft(editor, "empty")).screen).toBe("default");
    expect(setDraft(editor, "empty")).toEqual(editor);
    expect(analyse(improved)).toEqual(improved);
    expect(back(improved)).toEqual(improved);
    expect(leave(improved)).toEqual(improved);
    expect(settle({ ...analysed, pending: true }, "ok")).toEqual({ ...analysed, pending: true });
    expect(settle({ ...generating, pending: false }, "ok")).toEqual({
      ...generating,
      pending: false,
    });
    expect(hydrate(editor, { draft: "present", view: "default" })).toEqual({
      ...editor,
      draft: "present",
    });
  });

  test("hydrating analysis or improved restores that screen", () => {
    expect(hydrate(initialAppScreen(), { draft: "present", view: "analyzed" })).toEqual({
      draft: "present",
      improved: false,
      metrics: true,
      pending: false,
      screen: "analyzed",
      submitted: "none",
    });
    expect(hydrate(initialAppScreen(), { draft: "present", view: "improved" })).toEqual({
      draft: "present",
      improved: true,
      metrics: true,
      pending: false,
      screen: "improved",
      submitted: "present",
    });
    expect(hydrate(initialAppScreen(), { draft: "empty", view: "improved" }).metrics).toBe(false);
    expect(hydrate(initialAppScreen(), { draft: "empty", view: "default" }).draft).toBe("empty");
  });

  test("invariants reject impossible screens", () => {
    expect(
      appScreenInvariantsHold({
        ...initialAppScreen(),
        draft: "empty",
        metrics: true,
        screen: "analyzed",
      })
    ).toBe(false);
    expect(
      appScreenInvariantsHold({
        ...initialAppScreen(),
        pending: false,
        screen: "generating",
        submitted: "present",
      })
    ).toBe(false);
    expect(
      appScreenInvariantsHold({
        ...initialAppScreen(),
        improved: false,
        screen: "improved",
      })
    ).toBe(false);
    expect(appScreenInvariantsHold({ ...initialAppScreen(), metrics: true })).toBe(false);
    expect(
      appScreenInvariantsHold({
        ...initialAppScreen(),
        draft: "present",
        improved: true,
        pending: true,
        screen: "improved",
        submitted: "present",
      })
    ).toBe(false);
    expect(
      appScreenInvariantsHold({
        ...initialAppScreen(),
        pending: true,
        screen: "analyzed",
      })
    ).toBe(false);
    expect(
      appScreenInvariantsHold({
        ...initialAppScreen(),
        draft: "present",
        pending: true,
        screen: "generating",
        submitted: "none",
      })
    ).toBe(false);
    expect(
      appScreenInvariantsHold({
        ...initialAppScreen(),
        draft: "present",
        metrics: true,
        pending: true,
        screen: "generating",
        submitted: "present",
      })
    ).toBe(true);
  });
});
