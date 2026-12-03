"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import type { AppRole } from "@/lib/auth/staff-guard";
import { hasSupabaseSessionCookie } from "@/lib/navigation/app-entry";

/**
 * Who is looking at the page, as the BROWSER knows it: signed in or not,
 * their avatar emoji, and their role. One store for the whole tab, shared by
 * SiteHeader, BottomTabBar and useSignedIn.
 *
 * Why a store and not per-component state (2026-11-18, "the avatar
 * disappears after tapping Home"): the contributor area's header
 * (ContributorNav) is rendered on the server, but every public page uses
 * SiteHeader, which learned the session client-side. Tapping Home from My
 * Stories swaps one header for the other, so SiteHeader mounted fresh with
 * no idea who you were. Worse, it read the avatar from `profiles`, while
 * Account has saved it to `contributors` since 2026-09-10
 * (20260910090000_contributor_public_identity.sql) -- so even once the
 * session came back, the chosen emoji did not. Now:
 *  - the avatar is read the way the server reads it
 *    (lib/auth/roles.ts getCurrentUserAvatarEmoji): contributors first,
 *    profiles as the fallback;
 *  - the state outlives any one header, so a remount starts from what the
 *    tab already knows instead of from "signed out";
 *  - a header the server rendered for a proven session seeds it
 *    (ViewerIdentitySeed), so the very first public page after the
 *    contributor area is already right;
 *  - only an explicit sign-out (or a session lookup that answered "none")
 *    clears it -- a failed lookup (offline, a refresh that errored) keeps
 *    what we knew rather than blinking the avatar out.
 *
 * Display only, like everything it replaced: the role picks which menu
 * links are drawn, the session picks Sign in vs. avatar. Access is decided
 * by proxy.ts, the route-group layouts and RLS, never by this
 * (Engineering Rules 2-3). Both reads are the caller's own rows under RLS
 * ("contributors: owner reads own contributor record", "profiles: owner
 * reads own profile", "user_roles: read own role"). Public pages' server HTML
 * still carries nothing per-person: the server snapshot is always "unknown".
 */
export type ViewerIdentity = {
  status: "unknown" | "signed-in" | "signed-out";
  avatarEmoji: string | null;
  /**
   * What the Profile tab is labelled with: the viewer's own sign-in username
   * (public.usernames, owner-read only), else their display name. Null until
   * known, and the tab then says "Profile".
   */
  name: string | null;
  role: AppRole | null;
};

const UNKNOWN: ViewerIdentity = {
  status: "unknown",
  avatarEmoji: null,
  name: null,
  role: null,
};
const SIGNED_OUT: ViewerIdentity = {
  status: "signed-out",
  avatarEmoji: null,
  name: null,
  role: null,
};

let state: ViewerIdentity = UNKNOWN;
/** Whose avatar/role `state` holds (or is loading), so it is read once. */
let loadedFor: string | null = null;
/** Set by a server seed: the avatar/role are already right for this session. */
let seeded = false;
let started = false;
/** Whether the device's cookies have been looked at yet (once per tab). */
let primed = false;
/**
 * `state` says "signed-in" only because a session cookie is on the device,
 * not because supabase-js has confirmed it yet.
 */
let provisional = false;
let unsubscribeAuth: (() => void) | null = null;
const listeners = new Set<() => void>();

function setState(next: ViewerIdentity) {
  if (
    next.status === state.status &&
    next.avatarEmoji === state.avatarEmoji &&
    next.name === state.name &&
    next.role === state.role
  ) {
    return;
  }
  state = next;
  listeners.forEach((listener) => listener());
}

function markSignedOut() {
  provisional = false;
  loadedFor = null;
  seeded = false;
  setState(SIGNED_OUT);
}

function markSignedIn(userId: string) {
  provisional = false;
  if (state.status !== "signed-in") {
    setState({ ...state, status: "signed-in" });
  }
  if (loadedFor === userId) return;
  loadedFor = userId;
  // A seed came from the server for this same session: nothing to fetch.
  if (seeded) return;
  void loadIdentity(userId);
}

async function loadIdentity(userId: string) {
  try {
    await readIdentity(userId);
  } catch {
    // Offline or a failed read: keep what we knew, and let the next auth
    // event (or page) try again.
    if (loadedFor === userId) loadedFor = null;
  }
}

async function readIdentity(userId: string) {
  const supabase = createClient();
  const [contributor, profile, username, roleRow] = await Promise.all([
    supabase
      .from("contributors")
      .select("avatar_emoji")
      .eq("linked_user_id", userId)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("avatar_emoji, display_name")
      .eq("id", userId)
      .maybeSingle(),
    // Optional: an account without a username has no row here.
    supabase
      .from("usernames")
      .select("username")
      .eq("user_id", userId)
      .maybeSingle(),
    // maybeSingle(): an account with no role row is an ordinary
    // contributor, not an error worth logging.
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);
  // Signed out (or switched account) while this was in flight.
  if (loadedFor !== userId || state.status !== "signed-in") return;
  setState({
    status: "signed-in",
    avatarEmoji:
      contributor.data?.avatar_emoji ?? profile.data?.avatar_emoji ?? null,
    name: viewerTabName(username.data?.username, profile.data?.display_name),
    role: (roleRow.data?.role as AppRole | undefined) ?? null,
  });
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const supabase = createClient();

  supabase.auth.getSession().then(({ data, error }) => {
    if (data.session) markSignedIn(data.session.user.id);
    // "No session" is an answer; an error (offline, a refresh that failed)
    // is not -- keep whatever we knew. Except: a cookie-based guess whose
    // cookie supabase-js has just removed (a dead refresh token) was wrong.
    else if (!error || (provisional && !deviceHasSessionCookie())) {
      markSignedOut();
    }
  });

  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    // Deferred: supabase-js holds its auth lock while it runs these
    // callbacks, and loadIdentity's queries need that lock.
    setTimeout(() => {
      if (session) markSignedIn(session.user.id);
      else if (event === "SIGNED_OUT") markSignedOut();
    }, 0);
  });
  unsubscribeAuth = () => data.subscription.unsubscribe();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}

function deviceHasSessionCookie(): boolean {
  try {
    return hasSupabaseSessionCookie(
      document.cookie
        .split(";")
        .map((pair) => pair.split("=", 1)[0]?.trim() ?? ""),
    );
  } catch {
    return false;
  }
}

/**
 * The first answer the browser can give without waiting for anyone
 * (owner bug report, 2026-12-03: "the bar shows Sign in for a few seconds
 * every time I open the app"). supabase-js only answers getSession() after
 * it has refreshed an expired access token over the network -- and on a
 * cold start of the home-screen app the token has nearly always expired,
 * since /stories (where members land) is a public page the proxy never
 * refreshes on. So until then, the Supabase session cookie being on the
 * device (the same cookie-presence test the proxy uses to skip a member's
 * welcome page, lib/navigation/app-entry.ts) counts as "signed in".
 *
 * Read once, on the client only: hydration still uses the server snapshot
 * (always "unknown"), so public HTML carries nothing per-person and there is
 * no mismatch; React re-renders with this right after hydrating, which in
 * the home-screen app is still behind the launch splash. Display only: a
 * stale cookie draws the member's tabs for the moment until getSession()
 * answers "none" (or supabase-js signals SIGNED_OUT), and every link it
 * draws is still guarded by proxy.ts, the layouts and RLS.
 */
function primeFromDevice() {
  primed = true;
  if (state.status !== "unknown" || !deviceHasSessionCookie()) return;
  provisional = true;
  state = { ...UNKNOWN, status: "signed-in" };
}

const getSnapshot = () => {
  if (!primed && typeof document !== "undefined") primeFromDevice();
  return state;
};
// Server HTML (and hydration) is always the anonymous view.
const getServerSnapshot = () => UNKNOWN;

export function useViewerIdentity(): ViewerIdentity {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * What a server-rendered header already proved: a session, this avatar and
 * this role. Applied before paint on the client so a public header that
 * mounts next (tapping Home from My Stories) starts signed in.
 */
export function seedViewerIdentity(seed: {
  avatarEmoji: string | null;
  role: AppRole | null;
  /** Omitted by a header that doesn't know it. */
  name?: string | null;
}) {
  const { name, ...rest } = seed;
  seeded = true;
  provisional = false;
  // A seed without a name keeps whatever name the store already had.
  setState({
    status: "signed-in",
    ...rest,
    name: name === undefined ? state.name : name,
  });
}

/** The Profile tab's label: username first, else the display name. */
export function viewerTabName(
  username: string | null | undefined,
  displayName: string | null | undefined,
): string | null {
  return username?.trim() || displayName?.trim() || null;
}

/**
 * Sign-out happens on the server (signOutAction clears the cookies), so the
 * browser's auth listener never hears SIGNED_OUT and this store kept saying
 * "signed-in moderator" -- the bottom bar stayed the moderation one after
 * signing out (owner bug report, 2026-12-01). The sign-out forms call this
 * first (lib/auth/sign-out.ts). Display only, like the rest of the store.
 */
export function noteSignedOut() {
  markSignedOut();
}

/** After the viewer changes their avatar (Settings), without a reload. */
export function setViewerAvatar(avatarEmoji: string | null) {
  if (state.status !== "signed-in") return;
  setState({ ...state, avatarEmoji });
}

/**
 * Renders nothing; seeds the store from a header the server rendered for a
 * proven session (ContributorNav and the staff headers).
 */
export function ViewerIdentitySeed({
  avatarEmoji,
  role,
  name,
}: {
  avatarEmoji: string | null;
  role: AppRole | null;
  name?: string | null;
}) {
  useEffect(() => {
    seedViewerIdentity({ avatarEmoji, role, name });
  }, [avatarEmoji, role, name]);
  return null;
}

/** Tests only: forget everything, as a fresh tab would. */
export function resetViewerIdentityForTests() {
  unsubscribeAuth?.();
  unsubscribeAuth = null;
  state = UNKNOWN;
  loadedFor = null;
  seeded = false;
  started = false;
  primed = false;
  provisional = false;
  listeners.clear();
}
