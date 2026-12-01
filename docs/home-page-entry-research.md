# Should a returning user see the home page? — research and decision (2026-12-01)

**Question (owner):** do apps show their home/landing page to people who are already users? The
owner's view: the home page is a welcome for first-time, signed-out visitors only.

**Answer: yes, the owner is right.** In content apps a member's home is the content itself (the
feed), never a page about the app. Kakinotes now gives members no welcome page at all; returning
visitors who are not signed in keep a Home tab but no longer land on it when they open the app.

## What the evidence says

| Source                                                                                          | Finding                                                                                                                                                             | Confidence                                         |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Apple HIG, _Onboarding_                                                                         | Onboarding should be fast and optional; if people skip it on first launch, don't show it again on later launches. Keep it findable elsewhere.                       | Source-backed                                      |
| Nielsen Norman Group, _Mobile app onboarding_                                                   | Avoid onboarding where possible; don't keep promoting what users already know.                                                                                      | Source-backed                                      |
| Google Search Central, _Spam policies → Sneaky redirects_                                       | Lists "Redirecting users to an internal page once they are logged in" as a **legitimate** redirect. Crawlers have no session, so they always get the public home.   | Source-backed (quote verified)                     |
| X, Facebook, Instagram, Pinterest, Reddit, LinkedIn, GitHub, Medium, YouTube, Spotify, Duolingo | A signed-in user at `/` gets the feed/app, not the marketing page — mostly at the same URL. Notion and Slack redirect to the app instead.                           | General knowledge, not re-checked against a source |
| Forum/vendor material (Bubble, Laracasts, Optimizely)                                           | Pitfall: a client-side redirect flashes the landing page first, so decide on the server. Caveat: where content is public, some users still like to browse the home. | Anecdotal                                          |

Not found: any source on how content products treat a _returning signed-out_ visitor. Kakinotes
already has a natural signal for this: the country picker, which only appears on a first visit.

## Decision as built

**Members (signed in) have no home page.** Their home is the **Stories** tab, the way the feed is
home in Instagram or Pinterest:

- The phone tab bar has no Home tab for them: **Stories · Folders · My Stories · Profile**. That is
  four tabs, the same count as signed out (**Home · Stories · Contributors · Sign in**), so the bar
  never changes width when the session resolves (`components/bottom-tab-bar.tsx`).
- The header logo opens Stories for them, and the welcome page for visitors (`components/site-header.tsx`).
- Any request a member makes for `/`, `/my` or `/cn` gets a `307` to that country's Stories, unless it
  asks for the welcome on purpose with `?welcome=1`. That is what the **"Kakinotes home page"** button
  on the You page (`/account`) links to, so a member can still open the welcome page when they want it. This
  covers opening the app, old links and the "Back to home" links on error pages.

**Returning visitors (signed out, chose a country on an earlier visit) keep their Home tab.** They
skip the welcome only when they **open** Kakinotes at a home page from outside: the installed app's
icon (`start_url: "/"`), a bookmark, the address bar, or a link from another site
(`Sec-Fetch-Site: none` or `cross-site`). Tapping Home or the logo is `same-origin` and shows the
welcome as before.

**First-time visitors and crawlers** (no cookies) always get the welcome page and its country picker.

Code: `lib/navigation/app-entry.ts` (pure, unit-tested) runs at the top of `proxy.ts`, which now
matches `/`, `/my` and `/cn`. It returns a `307` (`Cache-Control: no-store`) before anything
renders, without calling Supabase. It decides only which public page someone starts on, never
access (Engineering Rules 2–3); a member is recognised by the presence of the Supabase session
cookie, not a verified session.

**Not chosen: a member dashboard** (GitHub / Duolingo style: continue your draft, new stories since
your last visit). It is a reasonable later step, but it would partly duplicate My Stories and
Notifications, and it should wait until we know what members come back for.

**Why Stories, not My Stories:** a contributor who signs in already lands on My Stories (that is
unchanged). Opening the app is about reading, and Stories is the closest thing Kakinotes has to a
feed. Readers, who are most users, have no My Stories.

## Known limits

- In the dev server the browser pane's top-level `/` still goes to the iPhone 17 frame
  (`next.config.ts`), so a cold open of `/` can only be checked with `curl` or on `/my` and `/cn`.
- Not checked on a real phone: whether iOS sends `Sec-Fetch-Site: none` when a home-screen PWA
  launches (Safari 16.4+ sends Fetch Metadata; if a launch sends no header, it falls back to today's
  behaviour, never a wrong redirect). Also unverified: whether pull-to-refresh on Home counts as
  an "opening" reload in iOS, which would move the person to Stories.
