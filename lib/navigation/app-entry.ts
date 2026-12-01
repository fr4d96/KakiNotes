import {
  countryFromCookieValue,
  countryUrlPrefix,
  type CountrySlug,
} from "@/lib/story/countries";

/**
 * "The home page is the front door, not the living room."
 *
 * A country's home page (/, /my, /cn) is the welcome a first-time visitor
 * needs: what Kakinotes is, why to trust it, a wall of its photos. Someone
 * who already knows that -- they are signed in, or they chose their country
 * on an earlier visit -- should open the app straight into the stories, the
 * way Instagram, Pinterest, YouTube or X open on the feed and never on their
 * marketing page once you are a user (research write-up, 2026-12-01).
 *
 * Two kinds of returning person, two rules:
 *
 *  - A MEMBER (signed in) has no welcome page at all. Their home is the
 *    Stories tab, as the feed is in Instagram or Pinterest: every request
 *    for a home page goes there -- opening the app, the logo, an old link.
 *    The tab bar has no Home tab for them (components/bottom-tab-bar.tsx)
 *    and the header logo already points at Stories, so this redirect is the
 *    backstop for links that still say "/" (owner decision 2026-12-01).
 *  - A RETURNING VISITOR (signed out, chose a country on an earlier visit)
 *    still has a Home tab, so the welcome stays reachable. They skip it only
 *    when they ENTER the site at a home page: the installed app (manifest
 *    start_url "/"), a bookmark, the address bar, or a link from another
 *    site. Tapping Home or the logo is a same-origin navigation and shows
 *    the welcome as before.
 *
 * How "entering" is told apart from "tapping Home": the browser's
 * Sec-Fetch-Site request header (sent by Safari 16.4+, Chrome, Firefox;
 * the browser sets it and page script cannot). "none" = the person started
 * this navigation (app icon, bookmark, address bar); "cross-site" = a link
 * from another site. "same-origin"/"same-site" = a link inside Kakinotes.
 * A missing header (old browser, a test) never redirects a visitor, so
 * their safe default is always the page as it is today.
 *
 * Where: proxy.ts, before the page renders, so it is a real 307 with no
 * flash of the home page or its loading skeleton first (a redirect() inside
 * the page arrives late, streamed after loading.tsx). The proxy does this
 * from the request alone -- no Supabase call -- so the home pages stay as
 * fast as before for everyone else.
 *
 * SEO: crawlers carry no cookies, so they always get the home page; the
 * redirect is a 307 (temporary) to a public page, and only ever for a
 * request that carries this device's own cookies.
 *
 * Security: this only chooses which PUBLIC page someone starts on. The
 * session check is a cookie-presence check, never a verified session, and
 * it must never be used for anything that grants access (Engineering Rules
 * 2-3). A stale or forged auth cookie can do no more than open its own
 * sender's app on the Stories tab.
 */

/** Sec-Fetch-Site values that mean "arriving from outside Kakinotes". */
const ENTRY_FETCH_SITES = new Set(["none", "cross-site"]);

/** Supabase's SSR session cookie: sb-<project-ref>-auth-token, possibly
 *  split into numbered chunks (.0, .1, ...) when large. */
const SUPABASE_AUTH_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

export type AppEntryInput = {
  /** The request's Sec-Fetch-Site header, or null when absent. */
  secFetchSite: string | null;
  /** Did this device choose a country on an earlier visit? */
  hasCountryChoice: boolean;
  /** Does the request carry a Supabase session cookie? */
  hasSessionCookie: boolean;
};

/** Should this request for a home page go to the Stories tab instead?
 *  Members always; returning visitors only when entering from outside.
 *  Pure, so it is unit-tested directly. */
export function shouldSkipWelcome({
  secFetchSite,
  hasCountryChoice,
  hasSessionCookie,
}: AppEntryInput): boolean {
  if (hasSessionCookie) return true;
  if (!secFetchSite || !ENTRY_FETCH_SITES.has(secFetchSite)) return false;
  return hasCountryChoice;
}

/** Any Supabase session cookie among these cookie names? */
export function hasSupabaseSessionCookie(names: Iterable<string>): boolean {
  for (const name of names) {
    if (SUPABASE_AUTH_COOKIE.test(name)) return true;
  }
  return false;
}

/**
 * `?welcome=1` on a home page: "I asked for the welcome page". A member has
 * no Home tab, but can still open the welcome on purpose from the button on
 * their You page (/account, owner request 2026-12-01); this flag is what
 * lets that one request through instead of sending them to Stories. It only
 * ever shows a public page, so honouring it for anyone is harmless.
 */
export const WELCOME_PARAM = "welcome";

/** A link to `country`'s welcome page that a member is not redirected
 *  away from. Points at the country's own home, never "/" for another
 *  country: "/" forwards to the remembered country and would drop the flag. */
export function welcomePageHref(country: CountrySlug): string {
  return `${countryUrlPrefix(country) || "/"}?${WELCOME_PARAM}=1`;
}

/** The country home pages, by path. */
const HOME_COUNTRY: Readonly<Record<string, CountrySlug | "remembered">> = {
  "/": "remembered",
  "/my": "malaysia",
  "/cn": "china",
};

/** Home paths the proxy must see (its matcher lists the same three). */
export const HOME_PATHS = Object.keys(HOME_COUNTRY);

/**
 * Where a request for a home page should go instead, or null to show the
 * home page. On "/" a returning reader goes to their remembered country's
 * Stories tab in one hop (not "/" -> "/my" -> "/my/stories").
 */
export function welcomeSkipTarget(request: {
  pathname: string;
  secFetchSite: string | null;
  cookieNames: readonly string[];
  countryCookie: string | undefined;
  /** The request carries ?welcome (WELCOME_PARAM): show the page. */
  asksForWelcome?: boolean;
}): string | null {
  const country = HOME_COUNTRY[request.pathname];
  if (!country || request.asksForWelcome) return null;
  const remembered = countryFromCookieValue(request.countryCookie);
  const skip = shouldSkipWelcome({
    secFetchSite: request.secFetchSite,
    hasCountryChoice: remembered !== null,
    hasSessionCookie: hasSupabaseSessionCookie(request.cookieNames),
  });
  if (!skip) return null;
  const target =
    country === "remembered" ? (remembered ?? "new-zealand") : country;
  return `${countryUrlPrefix(target)}/stories`;
}
