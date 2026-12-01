import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  activeViewTransition,
  animatePageChange,
  consumeUaVisualTransition,
  fallbackAnimation,
  noteUaVisualTransition,
} from "./page-motion";

function popstate(hasUAVisualTransition?: boolean) {
  const event = new Event("popstate");
  if (hasUAVisualTransition !== undefined)
    Object.defineProperty(event, "hasUAVisualTransition", {
      value: hasUAVisualTransition,
    });
  return event;
}

function pageElement() {
  const el = document.createElement("div");
  const animate = vi.fn();
  (el as unknown as { animate: typeof animate }).animate = animate;
  return { el, animate };
}

type DocWithVt = Document & { __reactViewTransition?: unknown };

beforeEach(() => {
  consumeUaVisualTransition();
  delete document.documentElement.dataset.vtSkip;
  delete (document as DocWithVt).__reactViewTransition;
});
afterEach(() => {
  delete (document as DocWithVt).__reactViewTransition;
});

describe("fallbackAnimation", () => {
  it("slides back pages in from the left and forward ones from the right", () => {
    expect(fallbackAnimation("back", false).keyframes[0]).toMatchObject({
      translate: "-24% 0",
    });
    expect(fallbackAnimation("forward", false).keyframes[0]).toMatchObject({
      translate: "24% 0",
    });
  });

  it("never starts a page fully invisible (no blank frame)", () => {
    for (const dir of ["forward", "back", "sibling"] as const)
      for (const reduced of [false, true])
        expect(
          fallbackAnimation(dir, reduced).keyframes[0].opacity,
        ).toBeGreaterThan(0);
  });

  it("is a short fade with no movement under reduced motion", () => {
    const { keyframes, options } = fallbackAnimation("back", true);
    expect(keyframes.some((k) => "translate" in k)).toBe(false);
    expect(options.duration).toBeLessThanOrEqual(120);
  });

  it("leaves no transform behind when it ends (no fill)", () => {
    expect(fallbackAnimation("back", false).options.fill).toBeUndefined();
  });
});

describe("iOS swipe-back (hasUAVisualTransition)", () => {
  it("marks the page so the view transition does not animate twice", () => {
    noteUaVisualTransition(popstate(true));
    expect(document.documentElement.dataset.vtSkip).toBe("");
    expect(consumeUaVisualTransition()).toBe(true);
    expect(consumeUaVisualTransition()).toBe(false); // read once
  });

  it("ignores a popstate the browser did not animate", () => {
    noteUaVisualTransition(popstate(false));
    noteUaVisualTransition(popstate());
    expect(consumeUaVisualTransition()).toBe(false);
  });

  it("goes stale after a second", () => {
    noteUaVisualTransition(popstate(true));
    expect(consumeUaVisualTransition(performance.now() + 5000)).toBe(false);
  });

  it("plays no fallback and clears the mark", () => {
    const { el, animate } = pageElement();
    noteUaVisualTransition(popstate(true));
    animatePageChange(el, "back");
    expect(animate).not.toHaveBeenCalled();
    expect(document.documentElement.dataset.vtSkip).toBeUndefined();
  });
});

describe("animatePageChange", () => {
  it("plays the fallback when no view transition is running (iOS Back)", () => {
    const { el, animate } = pageElement();
    animatePageChange(el, "back");
    expect(animate).toHaveBeenCalledTimes(1);
    expect(animate.mock.calls[0][0][0]).toMatchObject({ translate: "-24% 0" });
  });

  it("leaves a running view transition alone", async () => {
    const { el, animate } = pageElement();
    (document as DocWithVt).__reactViewTransition = {
      ready: Promise.resolve(),
      finished: Promise.resolve(),
    };
    expect(activeViewTransition()).not.toBeNull();
    animatePageChange(el, "back");
    await Promise.resolve();
    expect(animate).not.toHaveBeenCalled();
  });

  it("falls back when the browser skips the view transition", async () => {
    const { el, animate } = pageElement();
    const ready = Promise.reject(new Error("skipped"));
    ready.catch(() => {});
    (document as DocWithVt).__reactViewTransition = {
      ready,
      finished: Promise.resolve(),
    };
    animatePageChange(el, "back");
    await new Promise((r) => setTimeout(r, 0));
    expect(animate).toHaveBeenCalledTimes(1);
  });
});
