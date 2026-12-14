"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useToast } from "@/components/ui/toast";

// The `toast` query value -> its message key. "kept-private" deliberately
// says no review is coming, because the contributor has just been through a
// step whose every other outcome sends the story to a moderator -- leaving
// that unsaid invites them to wait for something that will never arrive.
const TOAST_KEYS: Record<
  string,
  "submitted" | "published" | "publishQueued" | "keptPrivate"
> = {
  submitted: "submitted",
  published: "published",
  "publish-queued": "publishQueued",
  "kept-private": "keptPrivate",
};

/**
 * submitOwnConsentAction (app/(contributor)/stories/[id]/preview/actions.ts)
 * redirects here on success rather than returning a state the submitting
 * page could render inline -- redirect() throws before React ever sees a
 * "success" state. This picks up the `toast` query param that redirect
 * appends and fires the confirmation here instead, then strips the param so
 * a refresh or back-navigation doesn't re-fire it.
 */
export function SubmissionToast() {
  const t = useTranslations("myStories.toasts");
  const router = useRouter();
  const searchParams = useSearchParams();
  const toastKey = searchParams.get("toast");
  const { showToast } = useToast();

  useEffect(() => {
    if (!toastKey) return;
    const messageKey = TOAST_KEYS[toastKey];
    if (messageKey) showToast(t(messageKey));
    const params = new URLSearchParams(searchParams);
    params.delete("toast");
    const query = params.toString();
    router.replace(query ? `/my-stories?${query}` : "/my-stories", {
      scroll: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once per toastKey value, not on every searchParams/router identity change
  }, [toastKey]);

  return null;
}
