import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

type AuthCallback = (
  event: string,
  session: { user: { id: string } } | null,
) => void;

const { client } = vi.hoisted(() => ({
  client: {
    session: null as { user: { id: string } } | null,
    sessionError: null as unknown,
    rows: {} as Record<string, unknown>,
    authCallback: null as AuthCallback | null,
    reads: [] as string[],
    /** When set, getSession() waits for this before answering. */
    gate: null as Promise<void> | null,
  },
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getSession: () =>
        (client.gate ?? Promise.resolve()).then(() => ({
          data: { session: client.session },
          error: client.sessionError,
        })),
      onAuthStateChange: (callback: AuthCallback) => {
        client.authCallback = callback;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
    },
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => {
            client.reads.push(table);
            return Promise.resolve({ data: client.rows[table] ?? null });
          },
        }),
      }),
    }),
  }),
}));

import {
  ViewerIdentitySeed,
  noteSignedOut,
  resetViewerIdentityForTests,
  useViewerIdentity,
} from "./viewer-identity";

function Probe() {
  const viewer = useViewerIdentity();
  return (
    <p data-testid="viewer">
      {viewer.status}|{viewer.avatarEmoji ?? "none"}|{viewer.role ?? "none"}
    </p>
  );
}

const viewer = () => screen.getByTestId("viewer").textContent;

beforeEach(() => {
  resetViewerIdentityForTests();
  client.session = null;
  client.sessionError = null;
  client.rows = {};
  client.authCallback = null;
  client.reads = [];
  client.gate = null;
  setSessionCookie(false);
});

const SESSION_COOKIE = "sb-testref-auth-token";
function setSessionCookie(on: boolean) {
  document.cookie = on
    ? `${SESSION_COOKIE}=base64-x; path=/`
    : `${SESSION_COOKIE}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

/** Holds getSession() until the returned function is called. */
function holdSession() {
  let release!: () => void;
  client.gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  return async () => {
    release();
    await act(async () => {});
  };
}

describe("viewer identity", () => {
  it("reads the avatar the way the server does: the contributor's first", async () => {
    client.session = { user: { id: "u1" } };
    client.rows = {
      contributors: { avatar_emoji: "🥝" },
      profiles: { avatar_emoji: "🐑" },
      user_roles: { role: "moderator" },
    };
    render(<Probe />);
    await vi.waitFor(() => expect(viewer()).toBe("signed-in|🥝|moderator"));
  });

  it("falls back to the profile's avatar when the identity has none", async () => {
    client.session = { user: { id: "u1" } };
    client.rows = {
      contributors: { avatar_emoji: null },
      profiles: { avatar_emoji: "🐑" },
    };
    render(<Probe />);
    await vi.waitFor(() => expect(viewer()).toBe("signed-in|🐑|none"));
  });

  // The 2026-11-18 bug: tapping Home swapped the contributor header for a
  // freshly mounted public one, which started from "signed out".
  it("keeps the avatar across a header remount, with no signed-out frame", async () => {
    client.session = { user: { id: "u1" } };
    client.rows = { contributors: { avatar_emoji: "🥝" } };
    const first = render(<Probe />);
    await vi.waitFor(() => expect(viewer()).toBe("signed-in|🥝|none"));
    first.unmount();

    render(<Probe />);
    expect(viewer()).toBe("signed-in|🥝|none");
  });

  it("starts signed in from a server-rendered header's seed, without re-reading", async () => {
    client.session = { user: { id: "u1" } };
    const contributorArea = render(
      <ViewerIdentitySeed avatarEmoji="🐧" role={null} />,
    );
    contributorArea.unmount();

    render(<Probe />);
    expect(viewer()).toBe("signed-in|🐧|none");
    await act(async () => {});
    expect(viewer()).toBe("signed-in|🐧|none");
    expect(client.reads).toEqual([]);
  });

  it("keeps what it knew when the session lookup fails", async () => {
    render(<ViewerIdentitySeed avatarEmoji="🐧" role={null} />);
    client.sessionError = new Error("offline");
    render(<Probe />);
    await act(async () => {});
    expect(viewer()).toBe("signed-in|🐧|none");
  });

  it("clears on sign-out", async () => {
    client.session = { user: { id: "u1" } };
    client.rows = { contributors: { avatar_emoji: "🥝" } };
    render(<Probe />);
    await vi.waitFor(() => expect(viewer()).toBe("signed-in|🥝|none"));

    vi.useFakeTimers();
    act(() => {
      client.authCallback?.("SIGNED_OUT", null);
      vi.runAllTimers();
    });
    vi.useRealTimers();
    expect(viewer()).toBe("signed-out|none|none");
  });
  it("clears a server-seeded moderator when the sign-out form says so", async () => {
    // A server-side sign-out never reaches the browser's auth listener, so
    // the seed from the staff header would otherwise outlive it.
    render(<ViewerIdentitySeed avatarEmoji="🐧" role="moderator" />);
    render(<Probe />);
    expect(viewer()).toBe("signed-in|🐧|moderator");
    act(() => noteSignedOut());
    expect(viewer()).toBe("signed-out|none|none");
  });

  // Owner bug report, 2026-12-03: every cold open of the home-screen app
  // showed the signed-out bar for a few seconds while supabase-js refreshed
  // the expired access token before answering getSession().
  describe("before supabase-js answers", () => {
    it("starts signed in when this device has a session cookie", async () => {
      setSessionCookie(true);
      client.session = { user: { id: "u1" } };
      client.rows = { contributors: { avatar_emoji: "🥝" } };
      const answer = holdSession();
      render(<Probe />);
      expect(viewer()).toBe("signed-in|none|none");
      await answer();
      await vi.waitFor(() => expect(viewer()).toBe("signed-in|🥝|none"));
    });

    it("stays unknown with no session cookie", () => {
      holdSession();
      render(<Probe />);
      expect(viewer()).toBe("unknown|none|none");
    });

    it("ignores Supabase's PKCE verifier cookie", () => {
      document.cookie = `${SESSION_COOKIE}-code-verifier=x; path=/`;
      holdSession();
      render(<Probe />);
      expect(viewer()).toBe("unknown|none|none");
      document.cookie = `${SESSION_COOKIE}-code-verifier=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    });

    it("corrects a stale cookie once the lookup answers 'no session'", async () => {
      setSessionCookie(true);
      const answer = holdSession();
      render(<Probe />);
      expect(viewer()).toBe("signed-in|none|none");
      await answer();
      expect(viewer()).toBe("signed-out|none|none");
    });

    it("corrects it when a failed refresh removed the cookie", async () => {
      setSessionCookie(true);
      const answer = holdSession();
      render(<Probe />);
      // supabase-js deletes the session cookie when the refresh token is dead.
      setSessionCookie(false);
      client.sessionError = new Error("Invalid Refresh Token");
      await answer();
      expect(viewer()).toBe("signed-out|none|none");
    });

    it("keeps the member's bar offline, while the cookie is still there", async () => {
      setSessionCookie(true);
      const answer = holdSession();
      render(<Probe />);
      client.sessionError = new Error("Failed to fetch");
      await answer();
      expect(viewer()).toBe("signed-in|none|none");
    });
  });
});
