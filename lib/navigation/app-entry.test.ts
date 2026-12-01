import { describe, expect, it } from "vitest";
import {
  hasSupabaseSessionCookie,
  shouldSkipWelcome,
  welcomePageHref,
  welcomeSkipTarget,
} from "./app-entry";

const returning = { hasCountryChoice: true, hasSessionCookie: false };
const signedIn = { hasCountryChoice: false, hasSessionCookie: true };
const firstVisit = { hasCountryChoice: false, hasSessionCookie: false };

describe("shouldSkipWelcome", () => {
  it.each(["none", "cross-site"])(
    "skips it for a returning reader arriving with Sec-Fetch-Site %s",
    (secFetchSite) => {
      expect(shouldSkipWelcome({ secFetchSite, ...returning })).toBe(true);
      expect(shouldSkipWelcome({ secFetchSite, ...signedIn })).toBe(true);
    },
  );

  it("always welcomes a first-time visitor", () => {
    expect(shouldSkipWelcome({ secFetchSite: "none", ...firstVisit })).toBe(
      false,
    );
  });

  it.each(["same-origin", "same-site"])(
    "keeps Home for a returning visitor who taps it in the app (%s)",
    (secFetchSite) => {
      expect(shouldSkipWelcome({ secFetchSite, ...returning })).toBe(false);
    },
  );

  it.each(["none", "cross-site", "same-origin", "same-site", null])(
    "always sends a member to Stories: they have no welcome page (%s)",
    (secFetchSite) => {
      expect(shouldSkipWelcome({ secFetchSite, ...signedIn })).toBe(true);
    },
  );

  it("never redirects a visitor without the header (old browsers)", () => {
    expect(shouldSkipWelcome({ secFetchSite: null, ...returning })).toBe(false);
  });

  it("never redirects a crawler: no cookies, so no session or country", () => {
    for (const secFetchSite of ["none", "cross-site", null]) {
      expect(shouldSkipWelcome({ secFetchSite, ...firstVisit })).toBe(false);
    }
  });
});

describe("hasSupabaseSessionCookie", () => {
  it("finds the session cookie, whole or chunked", () => {
    expect(hasSupabaseSessionCookie(["sb-abc-auth-token"])).toBe(true);
    expect(hasSupabaseSessionCookie(["sb-abc-auth-token.0"])).toBe(true);
  });

  it("ignores other cookies, including the PKCE verifier", () => {
    expect(
      hasSupabaseSessionCookie([
        "kakinotes-country",
        "sb-abc-auth-token-code-verifier",
      ]),
    ).toBe(false);
  });
});

describe("welcomeSkipTarget", () => {
  const opening = { secFetchSite: "none", cookieNames: [] as string[] };

  it("sends / to the remembered country's Stories tab in one hop", () => {
    expect(
      welcomeSkipTarget({
        ...opening,
        pathname: "/",
        countryCookie: "malaysia",
      }),
    ).toBe("/my/stories");
    expect(
      welcomeSkipTarget({
        ...opening,
        pathname: "/",
        countryCookie: "new-zealand",
      }),
    ).toBe("/stories");
  });

  it("keeps a country home in its own country", () => {
    expect(
      welcomeSkipTarget({
        ...opening,
        pathname: "/cn",
        countryCookie: "malaysia",
      }),
    ).toBe("/cn/stories");
  });

  it("sends a signed-in person with no country choice to New Zealand", () => {
    expect(
      welcomeSkipTarget({
        ...opening,
        pathname: "/",
        cookieNames: ["sb-abc-auth-token"],
        countryCookie: undefined,
      }),
    ).toBe("/stories");
  });

  it("leaves every other path and every first visit alone", () => {
    expect(
      welcomeSkipTarget({
        ...opening,
        pathname: "/stories",
        countryCookie: "malaysia",
      }),
    ).toBeNull();
    expect(
      welcomeSkipTarget({
        ...opening,
        pathname: "/",
        countryCookie: undefined,
      }),
    ).toBeNull();
    expect(
      welcomeSkipTarget({ ...opening, pathname: "/", countryCookie: "nope" }),
    ).toBeNull();
  });
});

describe("opening the welcome page on purpose (?welcome)", () => {
  const member = {
    secFetchSite: "same-origin",
    cookieNames: ["sb-abc-auth-token"],
    countryCookie: "malaysia",
  };

  it("lets a member through to the welcome page they asked for", () => {
    expect(welcomeSkipTarget({ ...member, pathname: "/my" })).toBe(
      "/my/stories",
    );
    expect(
      welcomeSkipTarget({ ...member, pathname: "/my", asksForWelcome: true }),
    ).toBeNull();
  });

  it("links to the country's own home, never through / (which would drop the flag)", () => {
    expect(welcomePageHref("new-zealand")).toBe("/?welcome=1");
    expect(welcomePageHref("malaysia")).toBe("/my?welcome=1");
    expect(welcomePageHref("china")).toBe("/cn?welcome=1");
  });
});
