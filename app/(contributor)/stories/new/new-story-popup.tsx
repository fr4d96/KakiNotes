"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CloseIcon } from "@/components/icons";
import { POP_MOTION, useDialogMotion } from "@/components/ui/dialog-motion";
import { useViewerIdentity } from "@/lib/auth/viewer-identity";
import type { StoryLimitState } from "@/lib/plans/limits";
import { isCountrySlug } from "@/lib/story/countries";
import { newStoryLimitAction } from "./actions";
import { NewStoryForm } from "./start-new-story";

const NEW_STORY_PATH = "/stories/new";

/**
 * "New story" opens a pop-up instead of a page (owner, 2026-12-15): the
 * same title form as /stories/new (NewStoryForm), and only "Start writing"
 * leaves the current screen -- createDraftAction creates the draft and
 * redirects into its editor, exactly as from the page.
 *
 * Mounted once in the root layout. Rather than rewire every New story link
 * (tab bar "+", My Stories, the avatar menu, the desktop nav, /cn), it
 * catches a plain left click on any same-origin link to exactly
 * /stories/new in the capture phase and prevents it; next/link skips
 * navigation for a click that is already defaultPrevented. So:
 *   - only for a signed-in viewer -- a signed-out one follows the link and
 *     the proxy sends them to sign in, as before;
 *   - a ?country= on the link (the /cn page) is kept as the story's country;
 *     with none, createDraftAction uses the header's remembered country;
 *   - modified clicks (new tab), /stories/new/import, and links clicked
 *     while already on /stories/new are left alone, and a direct visit to
 *     /stories/new still shows the full page.
 * The pop-up closes itself when the path changes (Start writing, or the
 * "import a PDF" link inside it).
 */
export function NewStoryPopup() {
  const signedIn = useViewerIdentity().status === "signed-in";
  if (!signedIn) return null;
  return <NewStoryPopupInner />;
}

function NewStoryPopupInner() {
  const t = useTranslations("newStory");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  useEffect(() => {
    pathRef.current = pathname;
  });

  // Open only while still on the path it was opened from, so navigating
  // away (Start writing's redirect) closes it with no effect needed.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt !== null && openedAt === pathname;
  const [country, setCountry] = useState<string | undefined>(undefined);
  const [limitState, setLimitState] = useState<StoryLimitState>({
    kind: "ok",
  });
  // A fresh form (empty title, no old error) every time it opens.
  const [formKey, setFormKey] = useState(0);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const close = () => setOpenedAt(null);
  const { onCancel } = useDialogMotion(
    dialogRef,
    open,
    () => POP_MOTION,
    close,
  );

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as Element | null;
      const link = target?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if (
        (link.target && link.target !== "_self") ||
        link.hasAttribute("download")
      ) {
        return;
      }
      const url = new URL(link.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        url.pathname !== NEW_STORY_PATH
      ) {
        return;
      }
      if (pathRef.current === NEW_STORY_PATH) return;

      event.preventDefault();
      const linkCountry = url.searchParams.get("country");
      // Open and focus inside the tap itself: iOS only raises the keyboard
      // for a focus() made during a user gesture.
      flushSync(() => {
        setCountry(
          linkCountry && isCountrySlug(linkCountry) ? linkCountry : undefined,
        );
        setFormKey((key) => key + 1);
        setOpenedAt(pathRef.current);
      });
      titleRef.current?.focus();
      // The "X of 20" counter / limit notice. Messaging only; the database
      // refuses a 21st story whatever this says.
      newStoryLimitAction()
        .then(setLimitState)
        .catch(() => {});
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="new-story-popup-title"
      onCancel={onCancel}
      onClick={(event) => {
        // A tap on the dimmed backdrop (the dialog box itself, outside the
        // card) closes it.
        if (event.target === event.currentTarget) close();
      }}
      className="m-0 mx-auto mt-[calc(env(safe-area-inset-top)+0.75rem)] w-[calc(100%-1.5rem)] max-w-md bg-transparent p-0 text-foreground backdrop:bg-black/45 md:mt-[12vh]"
    >
      <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="new-story-popup-title" className="text-xl font-bold">
            {t("title")}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label={tCommon("close")}
            className="press -mt-1.5 -mr-1.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/70 active:bg-surface-muted"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{t("intro")}</p>
        <NewStoryForm
          key={formKey}
          defaultCountrySlug={country}
          limitState={limitState}
          titleRef={titleRef}
          className="mt-5"
        />
      </div>
    </dialog>
  );
}
