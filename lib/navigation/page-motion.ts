/**
 * The page-change motion that does NOT depend on the View Transitions API
 * (components/page-transition.tsx). Two jobs:
 *
 * 1. iOS edge swipe-back. Safari already slides the previous page in under
 *    the reader's finger, and tells the page so with
 *    PopStateEvent.hasUAVisualTransition. React still starts its own view
 *    transition for that popstate, so the page would animate a second time
 *    (or blink, as the browser's picture is replaced by React's snapshot).
 *    `noteUaVisualTransition` marks the <html> element with
 *    `data-vt-skip`, and app/globals.css turns every view-transition
 *    animation off while it is there.
 *
 * 2. A fallback slide for when no view transition ran at all: a browser
 *    without the API, or one that started it and then skipped it. Back from
 *    a story in the iOS home-screen app is a popstate (history.back()), and
 *    WebKit does not reliably animate React's view transition for a history
 *    traversal (owner report 2026-12-01: "the screen just blinks"). Then the
 *    new page itself slides in with the Web Animations API -- the old page is
 *    already gone, so it never moves far and never starts invisible: it
 *    starts at 35% opacity over the page background (--background), so no
 *    frame is ever blank.
 *
 * Everything here is display-only and runs only in the browser.
 */

export type MotionDirection = "forward" | "back" | "sibling";

/** How long ago a popstate may be to still count for the page it brought. */
const UA_TRANSITION_WINDOW_MS = 1000;

let uaTransitionAt = -Infinity;

/** Popstate listener (capture phase, registered before the App Router's). */
export function noteUaVisualTransition(event: Event) {
  if (
    (event as PopStateEvent & { hasUAVisualTransition?: boolean })
      .hasUAVisualTransition !== true
  ) {
    uaTransitionAt = -Infinity;
    return;
  }
  uaTransitionAt = performance.now();
  document.documentElement.dataset.vtSkip = "";
}

/**
 * True once, for the page change that the browser has already animated
 * itself. Reading it clears it.
 */
export function consumeUaVisualTransition(now = performance.now()): boolean {
  const fresh = now - uaTransitionAt <= UA_TRANSITION_WINDOW_MS;
  uaTransitionAt = -Infinity;
  return fresh;
}

export function clearVtSkip() {
  delete document.documentElement.dataset.vtSkip;
}

type ReactViewTransition = { ready: Promise<void>; finished: Promise<void> };

/**
 * The view transition running right now, if any. React keeps the one it
 * started on `document.__reactViewTransition` until it finishes; where that
 * is missing, `:active-view-transition` still says whether one is running
 * (then `true`, with nothing to wait on).
 */
export function activeViewTransition(
  doc: Document = document,
): ReactViewTransition | true | null {
  const vt = (
    doc as Document & { __reactViewTransition?: ReactViewTransition | null }
  ).__reactViewTransition;
  if (vt && typeof vt.ready?.then === "function") return vt;
  try {
    if (doc.documentElement.matches(":active-view-transition")) return true;
  } catch {
    // Selector unknown: this browser has no view transitions to be running.
  }
  return null;
}

const EASE = "cubic-bezier(0.2, 0.75, 0.25, 1)";

/**
 * Keyframes for the fallback, or null for no motion. Mirrors the
 * `.vt-in-*` view-transition rules in app/globals.css, but shorter-travel,
 * because nothing sits underneath the new page here. `translate` (not
 * `transform`) and no fill: once it ends, the page wrapper has no transform
 * left, so it is not a containing block for `position: fixed` content.
 */
export function fallbackAnimation(
  direction: MotionDirection,
  reducedMotion: boolean,
): { keyframes: Keyframe[]; options: KeyframeAnimationOptions } {
  if (reducedMotion) {
    return {
      keyframes: [{ opacity: 0.35 }, { opacity: 1 }],
      options: { duration: 120, easing: "linear" },
    };
  }
  const from =
    direction === "forward"
      ? { translate: "24% 0", opacity: 0.35 }
      : direction === "back"
        ? { translate: "-24% 0", opacity: 0.35 }
        : { translate: "0 8px", opacity: 0.35 };
  return {
    keyframes: [from, { translate: "0 0", opacity: 1 }],
    options: {
      duration: direction === "sibling" ? 220 : 280,
      easing: EASE,
    },
  };
}

/** Plays the fallback on the new page's wrapper. */
export function playFallback(el: HTMLElement, direction: MotionDirection) {
  if (typeof el.animate !== "function") return;
  const reduced =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const { keyframes, options } = fallbackAnimation(direction, reduced);
  el.animate(keyframes, options);
}

/**
 * After a page change commits: decide between "the browser animated it",
 * "a view transition is animating it" and "nothing is -- play the fallback".
 * A view transition that is started and then skipped (its `ready` rejects)
 * also gets the fallback.
 */
export function animatePageChange(el: HTMLElement, direction: MotionDirection) {
  const vt = activeViewTransition();
  if (consumeUaVisualTransition()) {
    if (vt && vt !== true) vt.finished.then(clearVtSkip, clearVtSkip);
    else clearVtSkip();
    return;
  }
  clearVtSkip();
  if (vt === true) return;
  if (vt) {
    vt.ready.catch(() => playFallback(el, direction));
    return;
  }
  playFallback(el, direction);
}
