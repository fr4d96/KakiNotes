"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

/** How far (after resistance) a pull must travel to refresh on release. */
export const PULL_THRESHOLD = 72;
/** The page stops following the finger past this. */
const MAX_PULL = 140;
/** Where the page rests, spinner showing, while the refresh runs. */
export const HOLD_OFFSET = 56;
/** Finger travel is damped, so it takes a deliberate, "hard" pull. */
const RESISTANCE = 0.6;
/** Let the spinner paint before the page is torn down for the reload. */
const RELOAD_DELAY_MS = 150;
/** If the reload never happens (offline, blocked), stop spinning after this. */
const GIVE_UP_MS = 10_000;
/** Spring-back length; matches the transition in app/globals.css. */
const RELEASE_MS = 340;

type PtrPhase = "pulling" | "refreshing" | "releasing" | null;

/**
 * Hands the pull to CSS (app/globals.css, "Pull to refresh"): `--ptr-offset`
 * is the page's travel in px, `--ptr-k` how much of the top safe area to add
 * (0 to 1, so the spinner always sits below the status bar), and
 * `data-ptr` the phase. Written straight to <html> from the touch handlers,
 * not through React state, so the page tracks the finger with no render lag.
 */
function setPage(offset: number, phase: PtrPhase) {
  const root = document.documentElement;
  if (phase === null) {
    root.removeAttribute("data-ptr");
    root.style.removeProperty("--ptr-offset");
    root.style.removeProperty("--ptr-k");
    return;
  }
  root.dataset.ptr = phase;
  root.style.setProperty("--ptr-offset", String(Math.round(offset * 10) / 10));
  root.style.setProperty(
    "--ptr-k",
    String(Math.min(1, Math.round((offset / HOLD_OFFSET) * 100) / 100)),
  );
}

/**
 * Where a pull must never start: anything with its own drag or scroll
 * (maps, the photo viewer and sheets, which are <dialog>s, carousels), text
 * entry, and an explicit opt-out.
 */
const NO_PULL =
  'dialog, [role="dialog"], svg[role="group"], [aria-roledescription="carousel"], input, textarea, select, [contenteditable="true"], [data-no-pull]';

function isInstalledApp(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** True when the touch starts inside something that is itself scrolled down. */
function insideScrolledBox(start: Element | null): boolean {
  for (let el = start; el && el !== document.body; el = el.parentElement) {
    if (el.scrollTop > 0) return true;
  }
  return false;
}

/**
 * Instagram-style pull to refresh for the home-screen app, where iOS gives
 * none (Safari tabs have their own, so this stays off there). At the very
 * top of a page, dragging down moves the WHOLE page down with the finger
 * (damped, a rubber band) and a round refresh icon appears in the blank
 * space that opens above it, turning as it fills; released past the
 * threshold the page holds at the spinner's height while it RELOADS --
 * everything re-fetched, every component starting from fresh data, at the
 * top (a pull can only start at the top). Released short of it, the page
 * springs back. The motion is a CSS transform on the page's top-level
 * elements (GPU, no layout), driven by variables set on <html>.
 *
 * A full reload, not router.refresh() (2026-10-30): the soft refresh changed
 * nothing visible when nothing had changed, and pages that copy their server
 * data into state on first render (story folders, a journey's page) ignored
 * it altogether. The launch splash is skipped on a reload by the head
 * script in app/layout.tsx, so the reader sees the spinner, then the page.
 *
 * Listeners are passive (they never block scrolling), and a pull is only
 * considered when the page is scrolled to the top, no scroll lock is on (a
 * sheet or the photo viewer is open), and the touch did not start inside
 * anything in NO_PULL or an inner box that is itself scrolled. The touchmove
 * listener is the one non-passive one, and it only cancels the gesture while
 * a pull is under way at the top, so iOS's own bounce doesn't move the page
 * a second time. Rendered once, from the root layout.
 */
export function PullToRefresh({
  reload = () => window.location.reload(),
}: {
  /** The reload itself; injectable so tests can watch it. */
  reload?: () => void;
} = {}) {
  const t = useTranslations("common.pullToRefresh");
  const [pull, setPull] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);
  const releaseTimer = useRef<number | undefined>(undefined);
  const reloadRef = useRef(reload);
  useEffect(() => {
    reloadRef.current = reload;
  }, [reload]);

  useEffect(() => {
    /** Let go: spring the page back to rest, then clear the styles. */
    function release() {
      startY.current = null;
      pullRef.current = 0;
      setPull(0);
      setPage(0, "releasing");
      window.clearTimeout(releaseTimer.current);
      releaseTimer.current = window.setTimeout(
        () => setPage(0, null),
        RELEASE_MS,
      );
    }

    function onStart(event: TouchEvent) {
      if (event.touches.length !== 1 || !isInstalledApp()) return;
      if (window.scrollY > 0) return;
      if (document.documentElement.style.overflow === "hidden") return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(NO_PULL) || insideScrolledBox(target)) return;
      startY.current = event.touches[0].clientY;
    }

    function onMove(event: TouchEvent) {
      if (startY.current === null) return;
      const dy = event.touches[0].clientY - startY.current;
      // Scrolling up, or the page moved after all: not a pull.
      if (dy <= 0 || window.scrollY > 0) {
        if (pullRef.current !== 0) release();
        return;
      }
      // Rubber band: the further the finger goes, the less the page follows.
      const next = MAX_PULL * (1 - Math.exp(-(dy * RESISTANCE) / MAX_PULL));
      window.clearTimeout(releaseTimer.current);
      pullRef.current = next;
      setPage(next, "pulling");
      setPull(next);
      if (event.cancelable) event.preventDefault();
    }

    function onEnd() {
      if (startY.current === null) return;
      const pulled = pullRef.current;
      if (pulled < PULL_THRESHOLD) {
        if (pulled > 0) release();
        else {
          startY.current = null;
          pullRef.current = 0;
        }
        return;
      }
      startY.current = null;
      pullRef.current = 0;
      setPull(0);
      // Hold at the spinner's height while the reload runs.
      window.clearTimeout(releaseTimer.current);
      setPage(HOLD_OFFSET, "refreshing");
      setSpinning(true);
      window.setTimeout(() => reloadRef.current(), RELOAD_DELAY_MS);
    }

    function onCancel() {
      if (startY.current !== null) release();
    }

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("touchcancel", onCancel, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onCancel);
      window.clearTimeout(releaseTimer.current);
      setPage(0, null);
    };
  }, []);

  // Normally the reload replaces this page while it spins; if it never
  // does, don't spin forever.
  useEffect(() => {
    if (!spinning) return;
    const id = window.setTimeout(() => {
      setSpinning(false);
      setPage(0, "releasing");
      releaseTimer.current = window.setTimeout(
        () => setPage(0, null),
        RELEASE_MS,
      );
    }, GIVE_UP_MS);
    return () => window.clearTimeout(id);
  }, [spinning]);

  const progress = Math.min(1, pull / PULL_THRESHOLD);

  return (
    <>
      <div
        aria-hidden="true"
        data-state={spinning ? "refreshing" : pull > 0 ? "pulling" : "idle"}
        className="ptr-indicator"
        style={{ opacity: spinning ? 1 : Math.min(1, pull / 24) }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="ptr-icon"
          style={
            spinning ? undefined : { transform: `rotate(${progress * 270}deg)` }
          }
        >
          {spinning ? (
            <path d="M21 12a9 9 0 1 1-6.2-8.56" />
          ) : (
            <>
              <path d="M20 11a8 8 0 1 0-2.34 5.66" />
              <path d="M20 4v7h-7" opacity={progress >= 1 ? 1 : 0.55} />
            </>
          )}
        </svg>
      </div>
      <span role="status" className="sr-only">
        {spinning ? t("refreshing") : ""}
      </span>
    </>
  );
}
