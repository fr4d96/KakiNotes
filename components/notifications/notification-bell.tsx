"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { BellIcon } from "@/components/icons";
import { controlToneClasses } from "@/components/ui-tone";
import { createClient } from "@/lib/supabase/client";
import { NOTIFICATIONS_CHANGED_EVENT } from "@/lib/notifications/notifications-changed";
import { isLocale } from "@/i18n/locales";
import {
  describeNotification,
  formatNotificationAge,
  formatUnreadBadge,
  type NotificationRow,
  type NotificationView,
} from "@/lib/notifications/notification-view";

/** How often the badge re-counts while the tab is visible. */
const REFRESH_INTERVAL_MS = 60_000;
const LIST_LIMIT = 20;
/**
 * How long the dropdown waits for its list before offering "Try again".
 * Without a ceiling, a request that never settles -- typical when an iOS
 * home-screen app is woken after the screen was locked mid-request --
 * left the panel on "Loading…" forever, whatever the inbox held.
 */
export const LIST_TIMEOUT_MS = 10_000;

/**
 * The header bell: an unread badge, and a dropdown listing the caller's
 * inbox (supabase/migrations/20260911100000_notifications.sql). Rendered
 * beside UserAvatarMenu on every SIGNED-IN header (SiteHeader once its
 * client-side session check resolves, ContributorNav, StaffNav), so the
 * same bell is in the same place whether the person is reading, writing
 * or reviewing.
 *
 * Client-side data, like SiteHeader's own identity reads and for the same
 * reason: public pages never call the session server-side so their HTML
 * carries nothing per-person (and the data behind it can be cached and
 * shared), and a badge is exactly the kind of per-person detail that
 * must not be baked into a shared page. Every read is the caller's own
 * rows -- the three RPCs key on auth.uid() and nothing here is passed to
 * them but a limit and, when marking read, the ids of rows already shown.
 *
 * Refresh policy: the count is fetched on mount, again whenever the tab
 * becomes visible, and on a slow interval while it stays visible -- a
 * moderator who leaves the queue open in a tab still sees new
 * submissions arrive without reloading. The list itself is only fetched
 * when the dropdown opens; nobody needs twenty rows to draw a number.
 *
 * Marking read is optimistic: the row loses its dot and the badge drops
 * before the RPC returns, because the link is navigating away at the same
 * moment and a spinner nobody would see is not worth the state.
 */
export function NotificationBell({ inverted = false }: { inverted?: boolean }) {
  const t = useTranslations("notifications.bell");
  const tKinds = useTranslations("notifications.kinds");
  const tAge = useTranslations("notifications.age");
  const rawLocale = useLocale();
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<NotificationView[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);
  const menuId = useId();

  function supabase() {
    if (!supabaseRef.current) supabaseRef.current = createClient();
    return supabaseRef.current;
  }

  const refreshCount = useCallback(async () => {
    const { data, error } = await supabase().rpc(
      "count_my_unread_notifications",
    );
    if (!error && typeof data === "number") setUnreadCount(data);
  }, []);

  // Each loadList call takes a number; only the latest one may write state,
  // so a slow answer to an earlier open (or a timed-out request that
  // finally lands) never overwrites a newer one.
  const listRequestRef = useRef(0);

  const loadList = useCallback(async () => {
    const request = ++listRequestRef.current;
    let timer: number | undefined;
    let failed: boolean;
    let rows: NotificationRow[] = [];
    try {
      const timedOut = new Promise<{ data: null; error: Error }>((resolve) => {
        timer = window.setTimeout(
          () => resolve({ data: null, error: new Error("timeout") }),
          LIST_TIMEOUT_MS,
        );
      });
      const { data, error } = await Promise.race([
        supabase().rpc("list_my_notifications", { p_limit: LIST_LIMIT }),
        timedOut,
      ]);
      failed = !!error || !data;
      // The generated type marks read_at non-null (see NotificationRow);
      // the cast is the one place that mismatch is reconciled.
      if (!failed) rows = data as NotificationRow[];
    } catch {
      // A thrown request is a failed load, not an endless "Loading…".
      failed = true;
    } finally {
      window.clearTimeout(timer);
    }
    if (request !== listRequestRef.current) return;
    // State is only ever set after the await -- the open-effect calls this
    // synchronously, and a setState before the first await would run inside
    // the effect body itself.
    setLoadError(failed);
    if (failed) return;
    setItems(rows.map(describeNotification));
    void refreshCount();
  }, [refreshCount]);

  useEffect(() => {
    let active = true;
    void refreshCount();

    function onVisibilityChange() {
      if (active && document.visibilityState === "visible") {
        void refreshCount();
      }
    }
    const interval = window.setInterval(() => {
      if (active && document.visibilityState === "visible") {
        void refreshCount();
      }
    }, REFRESH_INTERVAL_MS);
    // The /notifications page marks rows read through a Server Action, which
    // re-renders that page but cannot reach this component's state -- without
    // this the header would sit at "3" beside a page already showing 2.
    function onNotificationsChanged() {
      if (active) void refreshCount();
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener(
      NOTIFICATIONS_CHANGED_EVENT,
      onNotificationsChanged,
    );
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener(
        NOTIFICATIONS_CHANGED_EVENT,
        onNotificationsChanged,
      );
    };
  }, [refreshCount]);

  useEffect(() => {
    if (!open) return;
    void loadList();

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, loadList]);

  function markRead(ids: string[] | null) {
    setItems((current) =>
      current
        ? current.map((item) =>
            ids === null || ids.includes(item.id)
              ? { ...item, unread: false }
              : item,
          )
        : current,
    );
    setUnreadCount((count) =>
      ids === null ? 0 : Math.max(0, count - ids.length),
    );
    void supabase()
      .rpc("mark_my_notifications_read", { p_ids: ids ?? undefined })
      .then(() => refreshCount());
  }

  const badge = formatUnreadBadge(unreadCount);
  const label =
    unreadCount > 0 ? t("labelWithCount", { count: unreadCount }) : t("label");

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={label}
        className={`relative flex h-11 w-11 items-center justify-center rounded-full border transition-transform md:h-10 md:w-10 hover:-translate-y-0.5 ${controlToneClasses(inverted)}`}
      >
        <BellIcon className="h-5 w-5" />
        {badge && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[0.65rem] font-black text-accent-foreground ring-2 ring-surface"
          >
            {badge}
          </span>
        )}
      </button>

      {/*
        -right-12, not right-0: the bell sits one 40px avatar + 8px gap left
        of the header's edge in every header that renders it, and a panel
        hung off the bell's own right edge overflowed the LEFT of a 375px
        viewport by 9px. Anchoring to the avatar's edge keeps it inside
        the header's content box at every width.
        On a phone that is not true: the staff header hides the avatar there
        (max-md:hidden), so the bell is the last item and -right-12 pushed
        the panel 48px off the right edge (owner bug report, 2026-12-01,
        /moderation/stories). Phones pin the panel to the screen instead,
        12px in from each side, just below the header.
      */}
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t("label")}
          className="z-50 max-h-[calc(100dvh-5rem-env(safe-area-inset-top))] overflow-y-auto max-md:fixed max-md:inset-x-3 max-md:top-[calc(env(safe-area-inset-top)+4rem)] md:absolute md:-right-12 md:top-12 md:w-80 rounded-xl border border-border-subtle bg-surface p-1.5 text-foreground shadow-xl"
        >
          <div className="flex items-center justify-between px-3 pt-1.5 pb-1">
            <p className="font-mono text-[0.625rem] tracking-[0.14em] text-muted-foreground uppercase">
              {t("label")}
            </p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markRead(null)}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline"
              >
                {t("markAllRead")}
              </button>
            )}
          </div>

          {loadError ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">
              Couldn&apos;t load notifications.{" "}
              <button
                type="button"
                onClick={() => void loadList()}
                className="font-semibold underline"
              >
                {t("tryAgain")}
              </button>
            </p>
          ) : items === null ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">
              {t("loading")}
            </p>
          ) : items.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">
              {t("allCaughtUp")}
            </p>
          ) : (
            <ul className="flex flex-col">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    role="menuitem"
                    onClick={() => {
                      if (item.unread) markRead([item.id]);
                      setOpen(false);
                    }}
                    className="flex items-start gap-3 rounded-lg px-3 py-2 hover:bg-surface-muted"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.unread ? "bg-accent" : "bg-transparent"}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-sm ${item.unread ? "font-bold" : "font-medium"}`}
                      >
                        {tKinds(item.headingKey)}
                        {item.unread && (
                          <span className="sr-only"> (unread)</span>
                        )}
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        &ldquo;{item.title}&rdquo;
                      </span>
                      {item.reason && (
                        <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                          {item.reason}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 pt-0.5 text-xs text-muted-foreground">
                      {formatNotificationAge(
                        item.createdAt,
                        undefined,
                        tAge,
                        locale,
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {/*
            Always present, including on the empty and error states: the
            dropdown shows at most LIST_LIMIT rows and its own failure is
            exactly when someone wants the real page.
          */}
          <div className="mt-1 border-t border-border-subtle pt-1">
            <Link
              href="/notifications"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2 text-center text-sm font-semibold hover:bg-surface-muted"
            >
              {t("seeAll")}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
