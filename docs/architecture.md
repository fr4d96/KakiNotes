# Architecture — Kakinotes

Prompts 1–3 (application foundation; authentication/profiles/roles/contributor identity; core story
schema, lifecycle, and RLS) are implemented — see
[docs/implementation-status.md](implementation-status.md) for exactly what's built versus planned.
Sections below describe what actually exists today; deferred/target pieces are marked as such.

## Application structure

Next.js 16 App Router, Turbopack, Server Components by default, strict TypeScript, no `src/`
directory, `@/*` import alias. Actual current tree:

```
i18n/                          # Simplified Chinese, phase 1 (2026-09-14)
  locales.ts                   # LOCALES/DEFAULT_LOCALE/isLocale/LOCALE_COOKIE + intlLocale()
                                # (en -> en-NZ, so the app's NZ date/number conventions survive).
                                # Dependency-free: imported by server, client and tests alike.
  request.ts                   # next-intl's getRequestConfig — reads the NEXT_LOCALE cookie,
                                # validates it against LOCALES, falls back to English, loads
                                # messages/<locale>.json. NO URL routing (see "Language" below).
  global.d.ts                  # types every t() key against messages/en.json
  messages/
    en.json, zh-CN.json        # the whole UI copy, namespaced by area. messages.test.ts holds the
                                # two files to identical key sets, identical ICU arguments, no empty
                                # values and no untranslated leftovers.
app/
  layout.tsx                  # <html lang>, NextIntlClientProvider, skip link, sitewide metadata.
                               # No header/footer/session check. NOT static since it reads the
                               # language cookie — the public pages cache their DATA instead.
  loading.tsx / not-found.tsx / error.tsx / global-error.tsx
  (public)/                   # anonymous-readable, static header+footer in its own layout
    layout.tsx
    page.tsx                  # home
    stories/, contributors/, about/,
    privacy/, terms/, community-guidelines/, copyright/   # placeholders
  (auth)/
    layout.tsx                # reuses the same static header/footer
    actions.ts                # 'use server' — sign-up/in/out, forgot/reset password
    sign-in/, sign-up/, forgot-password/, reset-password/   # page.tsx + client form component each
  auth/callback/route.ts       # NOT in the (auth) group — real URL /auth/callback. Handles both
                                # the `code` (PKCE) and `token_hash`+`type` (email link) shapes.
  (contributor)/
    layout.tsx                 # the ONLY place that resolves the session (getCurrentUser());
                                # redirects to /sign-in, then (since 2026-11-13) sends an ordinary
                                # contributor with no active Google Drive connection to
                                # /connect-drive; otherwise renders its own contributor nav
    actions.ts                 # 'use server' — profile update, contributor identity create/update
    my-stories/                 # real: list from list_my_stories(), status badges, Edit/Preview links
    stories/new/                 # real: title-only form -> create_self_service_draft -> redirect
    stories/[id]/
      edit/page.tsx, actions.ts   # authoring form (Server Actions) + mutation-queue-driven client form
      edit/upload-actions.ts      # 'use server' — begin/transcode-HEIC/finalize; bytes go
                                   # browser -> Storage directly, never through this server.
                                   # See "Upload reservation flow"
      preview/page.tsx             # force-dynamic, no-store, noindex — get_story_preview() only
      media-actions.ts             # shared signed-URL minting, used by edit + preview
    account/                    # real: profile form, contributor-identity form, sign-out
  (onboarding)/                 # signed-in steps that must be finished before (contributor) opens.
    layout.tsx                  # same sign-in check; SiteHeader only, no contributor nav
    connect-drive/              # the mandatory "connect Google Drive" step (see
                                # docs/google-drive-integration.md, "Mandatory Drive connection")
  (editor)/editorial/           # real UI as of Prompt 4 Sub-phase 4 — layout.tsx does the role
                                 # check (notFound()), proxy.ts's middleware is the real 404
                                 # guarantee (see "Staff routes" below); dashboard, new/, contributors/,
                                 # [id]/edit/, import-actions.ts
  (moderation)/moderation/route.ts  # still a Route Handler stub — see "Staff routes" below
  (admin)/admin/route.ts            # /admin itself is still a Route Handler stub (Phase 2)
  (admin)/admin/layout.tsx          # admin-only role gate for the pages below it
  (admin)/admin/users/              # Phase 1 role management: list, [id]/ detail + role-form.tsx,
                                 # actions.ts (setUserRoleAction -> admin_set_user_role())
lib/
  env.server.ts               # server-only, Zod-validated Supabase env vars
  supabase/
    client.ts                 # browser client (createBrowserClient), typed with Database
    server.ts                 # server client (createServerClient, next/headers cookies), typed
  auth/
    get-current-user.ts       # server-only, cache()-wrapped getClaims() wrapper
    contributor-guard.ts      # pure redirect-decision function, unit-tested directly
    roles.ts                  # server-only, cache()-wrapped "read my own role" query
    staff-guard.ts            # pure resolveStaffAccess() decision function, unit-tested directly
                                # (split out of roles.ts so the test file never imports
                                # "server-only" — see roles.ts vs staff-guard.ts below)
  i18n/
    format.ts                  # locale-EXPLICIT date/number/currency/relative-time/country
                                # helpers (no ambient locale, no server-only, no React), so the
                                # same function serves a Server Component, a Client Component
                                # and a plain test. English output is byte-identical to the
                                # hard-coded en-NZ it replaced.
    vocab.ts                   # picks a CLOSED vocabulary row's name in the visitor's language
                                # from the row itself (name / name_zh_cn), falling back to the
                                # English name. Also sorts by it. See "Language" below.
    set-locale-action.ts       # 'use server' — the ONLY writer of the language cookie; Zod-validated
  validation/
    issue-messages.ts         # turns the schemas' message KEYS into text at the trust boundary
                                # (translateIssue / firstIssueMessage / translateFieldErrors)
    auth.ts                   # Zod: sign-up/in, forgot/reset password
    profile.ts                # Zod: profile update, own-contributor create/update
    safe-redirect.ts           # resolveSafeReturnTo() — the one function every "next" param
                                # (sign-in redirect, auth callback) is required to pass through
    story.ts                   # Zod: text-only content blocks, revision input, consent input,
                                # report input — mirrors the DB constraints, not a substitute for them
  story/
    public-queries.ts          # anon-safe RPC wrappers (get_published_story, list_published_stories, ...)
    contributor-queries.ts     # caller-derived (session, never a userId param) owner-facing reads
    mutations.ts                # thin wrappers over every author/submit/consent/media RPC
    moderation.ts               # staff-facing reads + moderate/report RPC wrappers
    image-validation.ts, image-pipeline.ts  # magic-byte sniffing + the sharp-based pipeline (Sub-phase 2)
    active-lookups.ts           # active-only regions/destinations/tags (Sub-phase 3;
                                #   work_types reader removed 2026-08-16, see "Taxonomy" below)
    markdown-media.ts           # the ![[mediaId|width]] embed token: parse, extract, clamp, strip
    markdown-escape.ts          # escapeMarkdownText/escapeLeadingMarker — shared by BOTH
                                #   "external text -> our Markdown" paths (content-import.ts and
                                #   html-paste.ts) so they can never diverge
    markdown-text.ts            # Markdown -> rough reader text, word count, Ghost-style reading
                                #   time; shared by the editor's live counter and the moderation
                                #   quality heuristics so the two can't disagree
    content-import.ts           # SERVER: editorial HTML/plain-text import (node-html-parser)
    html-paste.ts               # BROWSER: clipboard text/html -> Markdown for the editor's paste
                                #   handler. DOMParser only — no node-html-parser, no Buffer, so
                                #   neither reaches the client bundle. Same tag/link/escape policy
                                #   as content-import.ts. See Engineering Rule 7.
    mutation-queue.ts           # client-side serialized, per-slot-coalescing async mutation queue
components/
  site-header.tsx, site-footer.tsx, mobile-nav-toggle.tsx, contributor-nav.tsx,
  placeholder-page.tsx, locale-toggle.tsx   # locale-toggle sits beside theme-toggle in all
                                             # three headers
  contributor/
    contributor-avatar.tsx      # the ONE contributor avatar: chosen emoji, else the initial letter.
                                #   Shared by the story attribution chip, the /contributors
                                #   directory card and the byline header, so the same person cannot
                                #   be an emoji on one surface and a letter on another.
  story/
    story-content-editor.tsx    # adapter between content_json and the Markdown editor below
    editor/
      markdown-editor.tsx           # CodeMirror 6 surface: toolbar (sticky under the site header),
                                    #   Cmd/Ctrl-B/I/K, rich paste, live word count + reading time
      markdown-commands.ts          # the plain-text transforms the toolbar, the shortcuts and the
                                    #   slash menu all share (split out to avoid a module cycle)
      markdown-live-decorations.ts  # Bear-style live preview + inline, drag-resizable images
      slash-commands.ts             # the "/" menu, on @codemirror/autocomplete for its built-in
                                    #   listbox/option/aria-activedescendant behaviour, plus the
                                    #   theme that makes the popup follow the app's light/dark tokens
    content-block-renderer.tsx  # renders the canonical schema as JSX, never dangerouslySetInnerHTML
    image-upload-manager.tsx    # client-side pre-checks + reorder/cover/detach/caption UI, in two
                                #   groups: images not yet placed in the text, and images already
                                #   in it (still describable — alt text/caption)
    preview-gallery.tsx         # signed-URL image gallery for the preview page
    story-edit-form.tsx         # the authoring form, owns the shared MutationQueue + version ref
proxy.ts                       # session-cookie refresh AND the redirect-to-sign-in-with-next
                                # decision for signed-out requests; matcher covers /my-stories,
                                # /stories/new, /account, and /stories/:id/(edit|preview)
supabase/
  config.toml, migrations/ (profiles/user_roles/contributors/contributor_links from Prompt 2; the
  full story domain — stories, story_revisions, relations, media, consent, moderation, all
  SECURITY DEFINER functions, public reads — from Prompt 3, see "Story domain" below),
  seed.sql (fictional local-only seed data, including story-domain fixtures — Docker-unverified,
  same limitation as every prior prompt)
types/
  database.ts                  # GENERATED (npm run supabase:types:linked) against the real linked
                                # project — regenerate after every new migration, do not hand-edit
tests/integration/
  story-rls.integration.test.ts   # real Auth/PostgREST calls against the linked hosted dev project,
                                    # run via `npm run test:rls` — see "RLS integration test setup"
  vitest.config.ts, vitest.rls.config.ts, vitest.setup.ts   # unit and RLS-integration runners
  e2e/                         # Playwright specs + playwright.config.ts (run from the repo root)
scripts/
  rls-test-cleanup.sql, run-rls-cleanup.mjs   # scoped, fail-closed dev-only cleanup for the above
  home.spec.ts                 # Playwright smoke test (public nav, staff-route 404s)
  locale.spec.ts               # the language toggle: <html lang>, cookie persistence, a
                                # server-rendered page in Chinese, keyboard operability, 375px
  auth.spec.ts                 # sign-up/in/forgot/reset pages render; protected-route redirect
                                # with safe next param; invalid callback link handling
```

`stories/[id]` (public detail — folder named `[id]` to match the sibling `(contributor)/stories/[id]/`
route group), `contributors`/`contributors/[slug]`, `sitemap.ts`/`robots.ts` are real, live as of
Prompt 5 — see "Public discovery and SEO (Prompt 5)" below. Still deferred: any moderation/admin UI
at all (Prompt 4 builds the publication _backend_ only for those roles — see "Media processing and
publication pipeline (Prompt 4)" below — Prompt 6 owns the moderation workspace that will call it).
Self-service authoring (`/stories/new`, `/my-stories`, `/stories/:id/edit`, `/stories/:id/preview`)
and editorial import/consent-approval (`/editorial/*`) are real UI as of Prompt 4 Sub-phases 3–4
respectively — see "Self-service authoring UI" and "Editorial import + consent/approval UI" below.
`/readiness` (the content-readiness dashboard + operational metrics, editor/moderator/admin) is
real UI as of Prompt 7 — see "Content readiness, operational metrics, and launch tooling (Prompt 7)"
below. New Prompt 7 modules not shown in the tree above: `app/(readiness)/readiness/` (layout,
nav, page, actions, verify-form), `lib/story/readiness.ts`, `lib/validation/readiness.ts`,
`lib/story/content-quality-checks.ts`, `components/story/whats-public-summary.tsx`,
`components/sticky-visible.tsx`, `tests/e2e/founding-story-workflow.spec.ts`.

## Authentication boundaries

- Supabase Auth via `@supabase/ssr`, cookie-based sessions. **No client-stored JWT reliance.**
- **The public layout never checks the session.** `app/(contributor)/layout.tsx` calls
  `getCurrentUser()` (wraps `supabase.auth.getClaims()` in React's `cache()`); the three staff
  Route Handlers call `getCurrentUserRole()` (wraps a `user_roles` self-read in `cache()`, itself
  built on `getCurrentUser()`). This is deliberate: it keeps every public page static and
  cache-friendly, at the cost of the global header never reflecting sign-in state — a signed-in
  contributor visiting `/about` still sees "Sign in" in the static header. The `(contributor)`
  layout renders its own nav instead, so there's no contradiction shown to a signed-in user in the
  one place that matters.
- `proxy.ts` refreshes the auth cookie for exactly the contributor routes (`/my-stories/:path*`,
  `/stories/new`, `/account/:path*`) — it does not run on public routes at all, so public traffic
  never invokes Supabase. As of Prompt 2, it also does the redirect-to-sign-in decision for
  signed-out requests to those routes (it's the only place with the actual requested pathname, so
  it's what builds the `?next=` param); the `(contributor)` layout keeps its own `getCurrentUser()`
  check as a defense-in-depth backstop, per Engineering Rule 3.
- Two Supabase client factories exist: `lib/supabase/client.ts` (browser, publishable key) and
  `lib/supabase/server.ts` (server, cookie-bound, per the current official `getAll`/`setAll`
  pattern — `setAll` is wrapped in try/catch because Server Components can't set cookies; the proxy
  is what actually persists a refreshed cookie for GET navigations, and Server Actions/Route
  Handlers can set cookies directly). Both are now generic over `types/database.ts`'s `Database`
  type.
- **No admin/service-role client exists yet, still.** Every Prompt 2 mutation (profile update,
  contributor create/update, role changes, contributor linking) runs as the calling user through
  the regular server client — RLS plus the `SECURITY DEFINER` functions described below are
  sufficient; nothing yet needs to bypass RLS outright. It lands, alongside its secret-key env var,
  with the first operation that actually needs it (e.g. image-derivative promotion in a later
  prompt).
- Roles now exist as data (`user_roles`, enum `app_role`: `user` / `editor` / `moderator` / `admin`).
  `lib/auth/roles.ts` reads the caller's own role only (RLS-enforced); `lib/auth/staff-guard.ts`
  holds the pure `resolveStaffAccess()` decision, split into its own file specifically so it can be
  unit-tested without importing `"server-only"` (the same reason `contributor-guard.ts` is separate
  from `get-current-user.ts`).

## Username sign-in (2026-09-09)

Sign-in accepts **an email or an optional username** in one field. Email sign-in is unchanged;
usernames are purely additive.

**Why the username is its own table.** `public.usernames` (one row per account,
`supabase/migrations/20260909090000_usernames.sql`), _not_ a `profiles.username` column. `profiles`
carries the policy "profiles: public can read opted-in profiles", which grants `anon` a row-level
SELECT — and **RLS filters rows, not columns**. A username column on `profiles` would be readable
by any anonymous caller holding the public anon key via `GET /rest/v1/profiles?select=username`,
handing out the login handle of every public-profile account. That is precisely the gap already
root-caused and closed for `contributors` in
`20260805100000_revoke_anon_contributors_table_grants.sql`. `usernames` has owner-only policies, no
anon policy at all, and `revoke all ... from anon` on top (Engineering Rule 16).

**Why the sign-in path needs the service-role client.** Supabase's `signInWithPassword` accepts an
email or a phone number and nothing else, so username sign-in is unavoidably "resolve the email
first, then sign in normally". At that moment the caller is **anonymous** — no session yet — and
emails live in `auth.users`, which the anon key cannot read. The usual answer in this codebase (a
`SECURITY DEFINER` function granted to `anon`) is unsafe here specifically: such a function is
callable directly over PostgREST by anyone holding the public anon key, which makes it a bulk
username-to-email harvester. There is no way to expose it to the sign-in form without exposing it
to everyone.

So `lib/auth/username-login.ts` is the **second and only other module** permitted to import
`lib/supabase/admin.ts` (the `no-restricted-imports` allowlist in `eslint.config.mjs`, alongside
`lib/story/image-pipeline.ts`). It is deliberately tiny: it takes no user id, role, or ownership
claim from the caller, it returns an email to server-side code only, and it never returns anything
to the browser. Every failure — unknown username, missing account, a missing
`SUPABASE_SERVICE_ROLE_KEY` (which makes `getAdminEnv()` throw, hence the whole body is wrapped) —
returns `null`.

**Telling the two shapes apart is a decision, not a guess.** `lib/auth/sign-in-identifier.ts` is a
pure, directly-tested classifier in the same spirit as `post-login-redirect.ts`. A username may not
contain `@` (`usernames_format` CHECK, mirrored in `lib/validation/username.ts`); an email must. So
no input can resolve two different ways. `signInSchema` validates the field as non-empty **and
nothing more** — enforcing the username shape at the login box would make it answer "is this even a
valid username?" before any credential check, which is a free format oracle. Anything unresolvable
folds into `GENERIC_SIGN_IN_ERROR` — the identical message a wrong password gets, asserted by test.

**Product shape, deliberately minimal.** Nullable and opt-in: nobody is backfilled, sign-up does
not ask, and an account with no row signs in by email exactly as before. Forgot-password remains
email-only. Setting a username lives in the "Sign-in" section of `/account`
(`username-form.tsx` → `setUsernameAction`), a separate form and a separate write from
`ProfileForm` because it targets a different table with different RLS. `user_id` always comes from
the server-known session, never the form (Rule 2). There is no "is it taken?" pre-check — the
unique index is the only thing that can actually decide a race, so its `23505` is the answer, same
pattern as `public_slug` in `updateProfileAction`.

**Rate limiting** — closed 2026-09-09, see the section below.

## Sign-in rate limiting (2026-09-09)

`signInAction` counts failed attempts in two independent buckets, both over a 15-minute window:
**per IP, 25** and **per identifier, 8**. Table `public.rate_limits`
(`supabase/migrations/20260909100000_auth_rate_limits.sql`), reached only through
`check_rate_limit()` and `record_rate_limit_attempt()`; the table itself has RLS on with zero
policies and all grants revoked, so a counter can never be read directly (which account is under
attack is not public information).

**Why a table, not an in-process counter.** This deploys to serverless functions. A `Map` in module
scope is per-instance and dies on every cold start, so it would see a fraction of the real attempts
and reset itself at exactly the moment load is applied. Postgres is the shared state this platform
already has, so this costs no new dependency (Engineering Rule 20).

**Why this does NOT get the service-role client.** `lib/auth/username-login.ts` earned the only
other exemption on a specific argument: a SECURITY DEFINER function returning an email would be a
bulk harvester for anyone holding the public anon key, so there was no anon-safe alternative. That
argument does not transfer. These functions return a boolean and a number of seconds and disclose
nothing about any account, so the ordinary SECURITY DEFINER pattern applies and the platform's most
privileged boundary stays at two files.

**Every failure path counts, including "no such account".** If only real accounts accumulated
failures, "this identifier never starts rate-limiting" would confirm the account does not exist —
an existence oracle that would quietly undo the single generic error message the sign-in path is
built around. So an unresolvable identifier records a failure exactly like a wrong password.
Covered by a test that says so.

**There is deliberately no "clear on success".** Such a function would have to be callable by
`anon` with an arbitrary key, which is an attacker resetting their own IP allowance before every
guess. Windows expire on their own instead.

**Everything fails open.** If the check cannot run — database unreachable, migration not applied,
RPC error — the sign-in proceeds unthrottled. A limiter that locks the whole platform out when its
own storage hiccups is a worse outage than the one it prevents, and the password check is still in
front of every account. Same reasoning as `hasContributorIdentity()`'s documented fail-open.

**Two limitations, stated plainly.** (1) A per-identifier limit is weaponisable: anyone can burn a
chosen account's allowance and lock its owner out for the window. That is inherent to per-account
limiting and is already possible through the form, which is equally scriptable — the RPC makes it
cheaper, not newly possible. Mitigated by short self-healing windows and by checking the IP bucket
first, so one source burns its own allowance after 25 failures and cannot go on burning others'.
(2) The IP is read from `x-real-ip` / `x-forwarded-for`, which are only as trustworthy as the proxy
in front; an origin reachable directly would let a caller mint a fresh bucket per request. The
per-identifier bucket does not depend on them. Since 2026-11-28 production sits behind a Cloudflare
Tunnel, whose `x-forwarded-for` can start with a caller-chosen value; `TRUSTED_CLIENT_IP_HEADER=
cf-connecting-ip` makes the limits read Cloudflare's own `cf-connecting-ip` first. Set it only where
Cloudflare is the sole way in (the origin listens on 127.0.0.1).

### Password reset (added same day)

`forgotPasswordAction` shares the machinery on separate buckets — `reset_ip` (20) and `reset_email`
(5) — over a **60-minute** window rather than 15. The longer window is the point: at 15 minutes,
five per window is still roughly 480 mails a day into one inbox.

Three things differ from sign-in, each deliberately:

1. **A throttled request returns the identical generic string and sends nothing.** This is the
   opposite of `signInAction`, where a throttled person _must_ be told or they will retype a correct
   password forever. Here the single fixed reply is the entire reason the action cannot confirm
   whether an address is registered, and a distinct "too many requests" message would punch through
   it — letting someone probe which addresses are having resets requested. A user who has hit the
   limit has by definition already been sent the mail they are asking for again.
2. **It counts every request, not every failure.** Flooding an inbox does not care whether the send
   succeeded. That is why `record_rate_limit_attempt()` was renamed to `record_rate_limit_attempt()`
   (`20260909110000_password_reset_rate_limits.sql`) — a misleading name on a security-relevant
   function is how a later change quietly assumes the wrong thing. Grants and comments survive an
   `alter function ... rename`, so nothing needed re-granting.
3. **Separate buckets, and the hash is salted with the scope name**, so a reset request can never
   spend a sign-in allowance or vice versa — one form locking the other would be a real outage.

**Same lockout trade-off as sign-in, in a new place:** flooding an address' reset allowance also
silently drops that person's own genuine reset request for the rest of the window. Inherent to
per-target limiting; the window self-heals.

### PDF import (2026-09-09) — rate limiting stops being auth-only

The three PDF Route Handlers — `/stories/new/pdf-preview` (any signed-in contributor),
`/editorial/new/pdf-preview` and `/editorial/new/pdf-attach` (editor/admin) — are the most expensive
thing anyone can ask this server to do: pdfjs-dist plus @napi-rs/canvas over an input of up to
75 MiB for up to `MAX_PDF_IMPORT_PAGES` pages, billed by the second on serverless. The abuse here is
resource exhaustion, not credentials.

**Keyed on the user id, with no IP bucket at all.** Every one of these routes is authenticated, so
the caller is already established server-side from the session — unspoofable, and free of the
shared-NAT problem the auth limits have to tolerate. The id always comes from the session, never
from the request (Engineering Rule 2).

**The check sits before `request.formData()`.** That call buffers the entire upload (up to
next.config.ts's 80mb `proxyClientMaxBodySize`) before the handler sees a byte, so refusing first is
what makes the limit save work rather than merely change the reply. Measured live: an allowed
request took 3.5s, a throttled one 419ms.

**Preview and attach have separate budgets** (20 each per hour). Preview is exploratory and repeated
— try a file, look at the thumbnails, try another; attach is the committed action at the end. A
shared budget would let heavy previewing block the very import the previewing was for.

**A 429 with `Retry-After`, not form state.** These are Route Handlers answering `fetch()`, so HTTP
status is the right channel; the auth actions return form state because that is what a Server Action
gives back. Third response shape, third context, same underlying counters.

**The table and functions lost their `auth_` prefix** in `20260909130000_generalise_rate_limits.sql`
(`rate_limits`, `check_rate_limit`, `record_rate_limit_attempt`, `prune_rate_limits`), and
`lib/auth/rate-limit.ts` moved to `lib/rate-limit.ts`, since none of it is auth-only any more.

**The one genuinely dangerous part of that migration, worth remembering:** a plpgsql function body
is stored as TEXT and resolved when CALLED, so renaming the table does _not_ update
`public.auth_rate_limits` inside those bodies — they simply start failing at call time. Combined
with this limiter being fail-open by design, that break would have been completely invisible: every
auth form would have kept working while enforcing nothing. The functions are therefore dropped and
recreated against the new name, with grants re-applied (a DROP takes its grants with it), and every
flow was re-exercised live afterwards to confirm counters still move.

### Signup (added same day) — the set is now complete

`signUpAction` gets `signup_ip` (10) and `signup_email` (3) over 60 minutes. Two abuses, one bucket
each: mass account creation from one source (every signup fires `handle_new_user`, so a junk row in
`auth.users` drags `profiles` and `user_roles` with it, plus a confirmation email per attempt), and
signing up repeatedly with **someone else's** address to mail them confirmations they never asked
for.

**A throttled signup is TOLD, unlike a throttled password reset.** This is the rule that decides
which of the two behaviours any future auth action should copy: _staying silent is only honest when
the person already has what they asked for._ A throttled reset user has already been sent their
email; a throttled signup user would have no account **and** no email, left waiting on a "check your
inbox" message that was simply untrue. Saying so leaks nothing — it is reachable by typing any
address into the form often enough, and says nothing about whether that address is registered.

**It counts every request, like reset and unlike sign-in**, because the harm — an email sent, an
account row created — is what a _successful_ call produces. A refused attempt is not counted: it
produces nothing, so there is nothing to throttle.

All three forms key the same address differently (the hash is salted with the scope name), so no
auth form can spend another's allowance — signing up must never be able to lock someone out of
signing in. A test asserts the three keys are distinct.

`rate_limits_scope_known` stays a closed list rather than an open pattern: a typo in a scope
name should fail loudly, not silently create an empty bucket that limits nothing. That was the third
migration widening it, and with signup covered there is no fourth entry point, so the churn stops.

**Applied 2026-09-09.** `20260909090000_usernames` is pushed and live, `types/database.ts` is
regenerated, and every call site is a plain typed `supabase.from("usernames")` — the temporary
`untypedTable()` scaffolding is gone. Verified against the live project: RLS enabled, 3 policies,
and `anon` holds neither SELECT nor INSERT on the table.

Pushing it surfaced a real migration-history gap worth remembering: `db push` **aborts before
applying anything** when the remote history contains a version with no matching local file, so the
first attempt silently changed nothing. The cause was
`20260908064045_cover_falls_back_to_first_photo` — applied through the Supabase MCP, which stamps
its own timestamp from the clock at apply time rather than using the filename, while the local file
was named `20260908090000`. The two conventions drift apart whenever both paths are used. Content
was proven identical (md5 of the live `list_my_stories()` body against the local file's: 1890
bytes, `30387ac25293abc53a0eec4747925e6e`), so the local file was renamed to match the deployed
version rather than repairing remote history. **Prefer one path or the other for a given project;
mixing `db push` and MCP `apply_migration` is what creates this.** On 2026-09-20 the same drift
recurred for `20260914092322_vocab_name_zh_cn` and `20260914092352_contributor_facts_regions_zh_cn`
(local files were named `150000`/`150100`; renamed to the MCP-applied versions after confirming the
remote names matched) before `20260920100000` could be pushed.

## Staff routes (Editorial / Moderation / Admin) — role-gated, still fail closed

`/moderation` and `/admin` are still **Route Handlers** (`route.ts`), not pages, performing a real
role check (`getCurrentUserRole()` + `resolveStaffAccess()`) instead of an unconditional 404. The
reason they stay Route Handlers is unchanged from Prompt 1: a page component calling
`next/navigation`'s `notFound()` gets streamed, and if the route is prerendered (or even forced
dynamic) the initial shell can flush as HTTP 200 before the 404 is attached deeper in the render
tree — verified directly during Prompt 1's build (`curl` showed `200 OK` for a page-based
`notFound()` even under `export const dynamic = "force-dynamic"`). A Route Handler sets the status
directly, with no rendering pipeline in between, so it reliably returns 404. Their real UI is
Prompt 6+ (moderation) — no navigation anywhere links to `/moderation`/`/admin` yet.

**Admin tooling Phase 1 (2026-08-23)** adds real pages _under_ `/admin` — `/admin/users` and
`/admin/users/[id]` — without disturbing the `/admin` stub itself: a Route Handler at a segment and
a `layout.tsx` in the same folder coexist, because a layout only ever wraps child page segments.
Those pages follow the settled pattern rather than the Route Handler one: the layout does the whole
role check synchronously with no Suspense boundary under it as defense in depth, and `proxy.ts`'s
`STAFF_ADMIN_PATH` check is what actually produces the true 404 status. `/admin/users/[id]` also
gets an existence check there (`can_view_user_account()`), for the same soft-404 reason the public
detail pages have one — an unknown account id returned a live 200 with the not-found UI before it
was added. Admin is the narrowest gate in the app: no editor/moderator fallthrough.

The account data itself comes from admin-gated `SECURITY DEFINER` RPCs (`list_user_accounts()`,
`get_user_account_detail()`), never `lib/supabase/admin.ts`'s service-role client — using the
service role would make the app the sole gatekeeper for who may list accounts, which Engineering
Rule 3 rules out. `auth.users` is unreachable from an authenticated PostgREST client at all, so a
definer function is also the only way to surface email/`last_sign_in_at` without the service role.

`/editorial` gained its real UI in Prompt 4 Sub-phase 4 — the JSON-stub Route Handler was removed
and replaced with real pages under `app/(editor)/editorial/`. This reintroduced exactly the failure
mode above, confirmed live: `app/(editor)/editorial/layout.tsx`'s role check (a plain,
non-streaming Server Component with no `loading.tsx`/Suspense anywhere under it, `notFound()`
called synchronously at the top) still returned **HTTP 200** for a signed-out `curl -i` request,
with the real 404 only appearing deep in the streamed RSC payload
(`NEXT_HTTP_ERROR_FALLBACK;404`) — a non-streaming layout alone was not sufficient to avoid the
Prompt 1 failure mode, contrary to what might be assumed from the code alone. **Fixed by moving the
authorization gate into `proxy.ts` (middleware)**, which runs before any RSC streaming and can set
a real response status directly: `/editorial` and every sub-path (`/editorial/new`,
`/editorial/contributors`, `/editorial/:id/edit`, ...) now query the caller's own role
(`user_roles`, via the same RLS-scoped "read own role" policy every other role check uses) inside
the middleware itself and return the identical flat `{ error: "Not Found" }` / 404 JSON body the
`/moderation`/`/admin` Route Handlers already use, for both signed-out and
signed-in-with-the-wrong-role requests — verified via `curl -i` after the fix, and covered by
`tests/e2e/home.spec.ts`'s pre-existing `"staff routes fail closed with a not-found response"` test
(which already asserted `/editorial` specifically, now genuinely exercising the real HTTP status).
The `layout.tsx` role check is kept as a defense-in-depth backstop, but the middleware check is
what actually provides the guarantee — the general lesson (a page-based `notFound()`, even
non-streaming, is not reliably a true HTTP 404 in this framework version; middleware is, since it
runs before any rendering) should be assumed for any future staff page-based route, not just this
one.

Anyone without the required role — including a perfectly valid session with the wrong role — gets
the identical flat 404 as a signed-out visitor; `resolveStaffAccess()`'s `{ ok: false }` case
deliberately carries no reason, so there is no behavioral difference to probe. `/editorial`'s real
UI is documented in "Editorial import + consent/approval UI (Prompt 4 Sub-phase 4)" below;
`/moderation`/`/admin`'s real UI remains Prompt 6+.

## Data-access conventions

- Every exposed table has RLS enabled — no exceptions (Engineering Rule 3, non-negotiable per
  rule 21). `profiles`, `user_roles`, `contributors`, and `contributor_links` all do as of Prompt 2.
- Server Actions re-validate ownership server-side even though RLS would also reject an unauthorized
  write — defense in depth per Engineering Rule 3. Concretely: every mutation in
  `app/(contributor)/actions.ts` derives the target row from `getCurrentUser()`'s server-known id via
  `.eq("id"/"linked_user_id", user.id)`, never from a client-supplied id field, and the RLS policy on
  the same table independently rejects any row that filter wouldn't already exclude.
- Client-supplied identifiers are only ever used to _look up_ a row; the authorization decision comes
  from the authenticated session + RLS + a server-side re-check. This is why `contributors.linked_user_id`
  can only be set at self-service insert time (`= auth.uid()`, enforced by RLS `WITH CHECK`) or via
  `public.link_contributor_to_user()` (a `SECURITY DEFINER` function that re-derives the caller's role
  server-side before writing) — never by a client passing an arbitrary `linked_user_id`/`contributor_id`
  pair.
- All mutations that matter go through Server Actions — never direct client-side writes to Supabase
  tables. (`lib/supabase/client.ts` exists for future interactive UI, e.g. realtime, but nothing
  currently writes through it.)

## RLS strategy — Prompt 2 (auth/profiles/roles/contributors)

Implemented in `supabase/migrations/`, in this order (each migration's RLS lives alongside the table
it protects, not in a separate file):

1. `20260802085013_helpers.sql` — generic `set_updated_at()` trigger function, reused by every table
   below.
2. `20260802085014_user_roles.sql` — `app_role` enum, `user_roles` table, and two
   `SECURITY DEFINER` functions with an explicit `search_path`:
   - `has_role(user_id, role)` — read-only, used _inside_ RLS policies on other tables. Existing as
     a separate `SECURITY DEFINER` function (rather than an RLS policy that queries `user_roles`
     directly) is what avoids infinite RLS recursion on `user_roles` itself.
   - `admin_set_user_role(target_user_id, role)` — the only way to change a role after account
     creation. Re-derives the caller's own role from the database before writing (never trusts a
     client claim), and refuses to let an admin demote themselves through this path.
     `user_roles` itself has **no INSERT/UPDATE/DELETE RLS policy for `authenticated` at all** — the
     only writers are `handle_new_user()` (below) and `admin_set_user_role()`, both `SECURITY DEFINER`.
     This is what makes "a user cannot assign themselves a protected role" structural, not just an
     application-level check.
3. `20260802085015_profiles.sql` — `profiles` table. SELECT: owner, or anyone when
   `public_profile_enabled = true AND public_slug IS NOT NULL`. UPDATE: owner only, `WITH CHECK
(auth.uid() = id)`. No INSERT policy (only `handle_new_user()` creates rows) and no DELETE policy
   (lifecycle follows `auth.users` via `ON DELETE CASCADE`).
4. `20260802085016_contributors.sql` — `attribution_type` and `contributor_status` enums,
   `contributors` table. SELECT: `public_status = 'public'`, or the linked owner, or any of
   editor/moderator/admin (see the Prompt 2 risk note below about this being row-level, not yet
   column-limited, for moderators). INSERT: two policies — self-service
   (`linked_user_id = auth.uid() AND created_by = auth.uid()`) and staff-prepared
   (`linked_user_id IS NULL AND created_by = auth.uid() AND` editor-or-admin). UPDATE: owner or
   editor/admin, but a `BEFORE UPDATE` trigger (`contributors_protect_privileged_fields()`) blocks
   _any_ non-staff change to `linked_user_id` or `created_by`, and blocks escalating `public_status`
   to `archived` — RLS's `WITH CHECK` can't see the pre-update row, so this had to be a trigger, not
   a policy clause. DELETE: admin only (hard delete is an exception path; normal removal is
   archiving, which retains the record per docs/content-governance.md).
5. `20260802085017_contributor_links.sql` — append-only audit table, no INSERT/UPDATE/DELETE RLS
   policy at all. The only writer is `link_contributor_to_user(contributor_id, user_id, note)`
   (`SECURITY DEFINER`), which re-checks the caller is editor/admin, locks the target row
   (`FOR UPDATE`), and raises if it's already linked to someone else — this is what makes
   contributor-identity hijacking structurally impossible rather than an application-level promise.
6. `20260802085018_handle_new_user.sql` — `AFTER INSERT ON auth.users` trigger
   (`SECURITY DEFINER`, explicit `search_path`, `ON CONFLICT DO NOTHING` on both inserts) that
   creates the default `profiles` row and the default `'user'` `user_roles` row for every new
   account. Idempotent by design, so a retried/duplicated trigger invocation never errors.

See "Manual Supabase settings required" in
[docs/implementation-status.md](implementation-status.md) for the project-level auth settings these
migrations assume (email confirmation, password minimum length, redirect allow-list).

### Resolved trade-off (Prompt 2–5): moderator visibility into `contributors` was row-level, not column-level

The Prompt 2 brief asked that "moderators receive only the identity fields necessary for moderation."
Until Prompt 6 Stage 1, `contributors` RLS granted moderators full-row SELECT (same as editor/admin)
rather than a column-restricted view — deferred because Postgres RLS is row-level only (column-level
restriction needs either a dedicated view or per-app-role Postgres roles, more scope than a role model
with no moderation UI yet justified) and no moderation UI existed to need it.

**Resolved in Prompt 6 Stage 1**
(`supabase/migrations/20260805101000_narrow_moderator_contributor_access.sql`, live-verified): rather
than building the view/column-restriction machinery this section originally proposed, the simpler fix
was to remove moderator access to `contributors` entirely — `get_story_for_moderator()` (same stage)
sources attribution/display fields from the revision's own `story_publication_consents` snapshot
(`attribution_type`/`attribution_value`, captured at submission time), never a live `contributors`
join, so no moderator-reachable code path needs table access at all. Confirmed by grepping the whole
repo for `.from("contributors")` before removing the policy: the only remaining call sites are the
contributor's own self-service identity actions and the editor/admin editorial contributor list, both
already covered by separate, untouched policies.

## Story domain (Prompt 3) — schema, lifecycle, and access model

Implemented: `stories`, `story_revisions`, per-revision relations (locations/work types/tags), media,
publication consent, and moderation/reporting. **Storage buckets and the real image-processing
pipeline are Prompt 4** (see "Roadmap" below) — this phase only builds the schema-level guarantees
that make that safe to add later (`promote_story_media()` exists but is deliberately ungranted).

### Governing principle: no direct table access, for anyone

Every table in the story domain (`stories`, `story_revisions`, the three per-revision relation
tables, `story_media`/`story_revision_media`, `story_publication_consents` and its note table,
`moderation_actions`/`moderation_action_notes`, `story_reports`, `editorial_actions`) has RLS
**enabled with zero policies**, and every default PostgREST/Supabase table grant to `anon` and
`authenticated` is explicitly revoked (`20260803090900_lock_down_story_domain_grants.sql`) — this
second step turned out to matter: Supabase grants broad table privileges to `anon`/`authenticated`
by default on schema-`public` tables, independent of RLS, so "RLS enabled with no policies" alone
denies all _rows_ but does not by itself deny the _query_. With both in place, a direct
`supabase.from('stories').select()` is rejected at the grant level (`42501`), not merely
RLS-filtered to an empty result — confirmed directly by the integration suite.

Every read and every write — anonymous, owner, linked contributor, assigned editor, moderator,
admin — goes through a `SECURITY DEFINER` function that re-derives the caller's identity/role from
the database. Only `regions`/`destinations`/`work_types`/`tags` (no ownership, no lifecycle, no
sensitive columns) keep plain RLS with real grants (`active = true` readable by anyone; writes
admin-only).

### Taxonomy: tags only (2026-08-16)

`tags` is the platform's single story taxonomy. `work_types` was retired: every non-fixture row is
`active = false`, no UI reads the table, and no query the app sends passes `p_work_type_id`. Nothing
was dropped — the table, `story_revision_work_types`, `set_revision_work_types()`, and every
`p_work_type_id` parameter remain, because published revisions still carry work-type rows and the
live RLS suite still exercises that RPC. The useful work concepts (Horticulture, Viticulture,
Construction, Tourism, Retail, Farm work, ...) are now ordinary tags.

A contributor may add as many tags as they like, including labels of their own, up to 20 per
revision. `set_revision_tags()` is the enforcing boundary: it deduplicates case-insensitively, folds
a typed label that names an existing `tags` row into a reference to that row (so contributors never
need write access to the admin-managed lookup table), and rejects anything past the cap.

Every function follows one template: `set search_path = ''` (schema-qualify everything), re-derive
caller identity/role from the database (never trust a parameter), lock the row(s) being mutated
(`select ... for update`), check current state (raise a specific exception on anything invalid —
retries are safe, not silently corrupting), write, then
`revoke execute on function ... from public, anon, authenticated;` followed by
`grant execute on function ... to authenticated;` (`, anon` too for the three public-read
functions). Internal `_`-prefixed helpers (`_is_story_owner`, `_revision_is_editable`,
`_latest_valid_consent_for_revision`, `_require_processed_media`, `_authorize_revision_edit`,
`_generate_story_slug`, `_terminalize_active_revision`) get the `revoke` line and **no** `grant` —
Postgres grants `EXECUTE` to `PUBLIC` by default on function creation, so skipping the explicit
revoke would silently make an "internal" helper callable over the API despite the naming
convention.

### Entities

- **`stories`** — stable identity + lifecycle pointer: `contributor_id`, nullable `owner_user_id`
  (null for an editorial import not yet linked to an account), `source_kind`
  (`self_submitted`/`editorial_import`), globally-unique `slug`, `visibility`, `lifecycle_status`,
  `current_draft_revision_id`/`published_revision_id` (both validated by a trigger, see below),
  `assigned_editor_id`, `consent_revoked_at`/`consent_revoked_by`, `version` (optimistic
  concurrency counter for the whole story, not per-revision).
- **`story_revisions`** — versioned content snapshots. `revision_status`:
  `draft`/`submitted`/`approved`/`rejected`/`changes_requested`/`withdrawn`/`superseded`. **Only
  `draft` is ever content-editable** — every other status is frozen forever
  (`story_revisions_protect_immutable_content()`, a `BEFORE UPDATE` trigger that blocks changes to
  any content column once `revision_status <> 'draft'`, regardless of caller). "Going back to
  editing" always means a brand-new revision row (`create_next_draft_revision()`), never reopening
  an old one — this is what makes `revision_id` a true immutable snapshot everywhere it's
  referenced (consent grants, the published pointer, moderation decisions). `trip_year` is an
  independent, directly-entered column (not derived from `trip_start_date`), so a year-only story
  with no exact dates is representable. `content_json` is a controlled block array
  (`paragraph`/`heading`/`quote`/`list`/`table`/`image`, see `lib/validation/story.ts`). An
  `image` block is a _reference_ (`mediaId`) to an already-uploaded, already rights-confirmed
  `story_revision_media` row, positioning it within the text — never a raw URL, and never a
  duplicate of that row's `alt_text`/`caption`/`decorative` (kept structurally separate to avoid
  duplicate captioned-image state; `save_revision_draft` rejects any `mediaId` not attached to the
  same revision). Images not placed inline still render in the trailing gallery, built from the
  same `story_revision_media` rows.
  `editor_note` lives in a sibling table, `story_revision_editor_notes` (staff-only, no owner
  policy at all) — RLS can't hide one column of an otherwise-readable row, so it isn't one.
- **Per-revision relations** — `story_revision_locations` (a trigger enforces the selected
  destination belongs to the selected region), `story_revision_work_types`, `story_revision_tags`,
  and `story_revision_expenses` (2026-09-03: an optional per-category money breakdown, one row per
  `expense_categories` entry, independent of the revision's own lump `total_expense_nzd_cents` —
  a partial breakdown is valid, so nothing constrains the parts to sum to the whole).
  `expense_categories` itself is a **lookup** table, sitting with regions/destinations/tags rather
  than here, because it is reference data with no ownership — the split throughout this schema is
  by access model, not by topic. Unlike tags it is deliberately **closed**: no contributor-authored
  labels, since expenses only earn their keep if they can be aggregated across stories.
- **Media** — `story_media` (story-scoped, reusable across revisions) and `story_revision_media`
  (revision-scoped presentation: `alt_text`/`caption`/`decorative`/`sort_order`/`is_cover`, with a
  deterministic `unique (revision_id, sort_order)` and a partial-unique index for at most one cover
  per revision). `attach_story_media()` sets only source-side columns;
  `approved_public_storage_path`/`metadata_removed_at`/`processed_*`/`sha256` can only be set by
  `promote_story_media()`, which **has no grants at all in this phase** — not reachable via the API
  by any role. Prompt 4's real storage-bucket/image-processing pipeline must deliberately establish
  its own trusted access to it (an explicit grant to whatever mechanism it introduces —
  `service_role` does **not** automatically bypass function `EXECUTE` privilege, that's a separate
  privilege system from RLS bypass).
- **Consent** — `story_publication_consents` is append-only: every row is a genuine grant bound to
  one specific, immutable `revision_id` (`unique (revision_id)`), with an `event_number` sequence
  (`unique (story_id, event_number)`) assigned under a row lock. There is exactly **one** way to
  create a grant row: `submit_revision_with_consent()` — consent is recorded atomically with the
  exact submission it authorizes, never as a standalone prior step something else later trusts. An
  editor's early offline evidence gathered during import prep can be _noted_ (`log_editorial_action`,
  plain audit text) but authorizes nothing until re-confirmed at submission time against the exact
  revision being submitted. `confirmation_method = 'account'` requires the caller to be the story's
  linked contributor; the four offline methods (`email`/`written_message`/`in_person`/`other`)
  require the caller to be the assigned editor or an admin, **and** only apply to
  `source_kind = 'editorial_import'` stories. Revocation is a single terminal flag on `stories`
  (`consent_revoked_at`/`consent_revoked_by`, not another event row) — checked by both
  `submit_revision_with_consent()` and `moderate_revision()`'s approve path, and no function ever
  clears it (no restoration path exists in this phase). `internal_note` lives in a sibling table,
  `story_publication_consent_notes` (staff-only).
- **Moderation/reporting** — `moderation_actions` + `moderation_action_notes` (append-only,
  insert-only via `moderate_revision()`), `story_reports` (`reporter_id` nullable —
  `on delete set null` — set from the session at creation time, never null on insert; a partial
  unique index prevents a second `open` report by the same reporter on the same story),
  `editorial_actions` (append-only import-prep audit trail, distinct from `moderation_actions` per
  Engineering Rule 5).

### Lifecycle

`stories.lifecycle_status` only leaves `published` for `archived` — a replacement revision's
`draft`/`submitted`/`rejected`/`changes_requested` cycle happens entirely on
`story_revisions.revision_status` without ever touching the story root, so the previously-published
revision stays live throughout. For **first publication** (`published_revision_id is null`),
`moderate_revision()`'s reject/changes-requested paths _do_ set `stories.lifecycle_status`
accordingly (`rejected`/`changes_requested`), since there's no separately-live published content to
protect yet.

`create_next_draft_revision()` is the single function for "start editing again," covering first-
publication restarts (after `rejected`/`changes_requested`/a withdrawn submission) and starting or
retrying a published-story replacement. It clones the source revision's content, relations, and
media presentation (not `editor_note` — staff-internal, not carried forward automatically). Its
source-selection rule handles all three cases with one comparison: the most recent terminal
revision (`rejected`/`changes_requested`/`withdrawn`) is used **only if its `revision_number` is
newer than the currently published one** — otherwise it clones `published_revision_id`. This avoids
a stale, older terminal revision (e.g. from a long-ago failed first-publication attempt) being
picked over the real currently-published content. Only one draft/replacement can be active at a
time — enforced by requiring `current_draft_revision_id is null` under a row lock before creating a
new one.

`withdraw_unstarted_submission()` reverts a `submitted` revision to `withdrawn` (frozen, like every
other exit — not reopened) and clears the pointer, but **only** if no `moderation_actions` row
already references it. Works identically for a first-publication submission (story reverts to
`draft`) and a replacement (story stays `published`, untouched).

`stories_validate_revision_pointers()` (`BEFORE INSERT OR UPDATE` trigger on `stories`) enforces
that `current_draft_revision_id` references a `draft`-or-`submitted` revision of the _same_ story,
and `published_revision_id` references an `approved` revision of the _same_ story — regardless of
caller.

### Notifications — the inbox is a trigger's output (2026-09-12)

`notifications` (`20260911100000`) is written by exactly one thing: an `AFTER UPDATE OF
revision_status` trigger on `story_revisions`. `submitted` fans one row out to every
moderator/admin except the actor; `approved` sends one row to the story's contributor
(`self_submitted` → `owner_user_id`, `editorial_import` → `contributors.linked_user_id`, no row
when that is null); leaving `submitted` by any decision marks the revision's `story_submitted`
rows read. No RPC calls it, no RPC can forget it.

Rejected / changes-requested (`20260912100100`) come from a second trigger, `AFTER INSERT` on
`moderation_actions`, because `moderate_revision()` flips the status before it writes the audit
row that carries `user_facing_reason` — and the reason is the point: no contributor-facing RPC
returns it, so the inbox row (`notifications.reason`) is where the contributor reads it. Both
triggers share `_notification_recipient_for_story()` for the recipient rule.

Access is the story-domain model: no grants, no policies, three `SECURITY DEFINER` RPCs keyed on
`auth.uid()` (`list_my_notifications`, `count_my_unread_notifications`,
`mark_my_notifications_read`). The table stores title and slug snapshots but no routes —
`lib/notifications/notification-view.ts` decides where a kind leads. The story/revision foreign
keys are the one `on delete cascade` in the domain (see "Deletion policy" — an inbox row is
derived, not audit), and `scripts/rls-test-cleanup.sql` still deletes them explicitly because
`replica` mode disables cascades too.

`components/notifications/notification-bell.tsx` renders beside the avatar in every signed-in
header and reads client-side (count on mount / tab-visible / 60s; list on open), for the same
cacheability reason `SiteHeader` reads identity client-side.

`/notifications` (`app/(contributor)/notifications/`) is the full page behind the dropdown's "See
all". It sits in the contributor group for the same reason `/account` does — signed-in-only, not
role-gated, staff included — and `proxy.ts` protects it via `PROTECTED_PATHS`. Its mark-read is a
Server Action over real `<form>` submits (works without JavaScript, re-renders from the database),
unlike the bell's optimistic client RPC. Because the bell is a sibling Client Component that
`revalidatePath` cannot reach, the page dispatches `NOTIFICATIONS_CHANGED_EVENT`
(`lib/notifications/notifications-changed.ts`) after a successful mark-read and the bell
re-counts — without it the header badge sits stale beside an already-updated page.

### Private stories — the branch that never enters review (2026-09-07)

`lifecycle_status` gained a `private` value, and the submit step became a choice of two
destinations rather than one:

|                    | public                                  | private                    |
| ------------------ | --------------------------------------- | -------------------------- |
| RPC                | `submit_revision_with_consent()`        | `keep_revision_private()`  |
| consent row        | written                                 | **none**                   |
| `revision_status`  | `draft` → `submitted`                   | stays `draft`              |
| `lifecycle_status` | `draft` → `pending_review`              | `draft` → `private`        |
| `visibility`       | `private` → `public` at approval        | stays `private`            |
| moderator          | reviews it                              | never sees it              |
| images             | promoted to public delivery at approval | stay in the private bucket |

The governing idea: **moderation exists to protect what the public sees, so a story with no public
side has nothing to review.**

**Why the revision deliberately stays `draft`.** Three guarantees fall out of that one decision,
each of which would otherwise need its own rule someone could later forget:

1. `get_moderation_queue()` selects `where r.revision_status = 'submitted'`. A revision that never
   becomes `submitted` cannot appear in the queue — no new exclusion filter to maintain.
2. Approval is what promotes images out of the private bucket (`finalize_story_publication()`). A
   private story never reaches it, so Engineering Rules 13–14 hold by the code _not_ running.
3. `story_revisions_protect_immutable_content()` freezes a revision the moment it leaves `draft`.
   Immutability exists so a `revision_id` is a trustworthy snapshot of what was _consented to and
   published_. A private story consented to nothing and published nothing, so freezing would buy no
   guarantee and would cost the contributor the ability to keep working on their own story.

`_revision_is_editable()` is the single place that learned the new status (`lifecycle_status in
('draft', 'private', 'published')`), which is what keeps the editor, the preview page,
`save_revision_draft()` and every `set_revision_*` function working on a private story unchanged.

**Going public later needs no new function.** The private story's revision is still an editable
draft, so the contributor submits it through the ordinary `submit_revision_with_consent()` path,
which sets `pending_review` exactly as it does from `draft`. There is deliberately no
promote-to-public RPC, so going public is always the _same_ code path, with the same consent record
and the same review.

**Two refusals.** `keep_revision_private()` rejects an `editorial_import` (staff prepared it for
publication; locking it away would strand that work) and any story with a non-null
`published_revision_id` (unpublishing is a take-down, and already has a governed, audited flow —
`request_story_takedown()` / `revoke_publication_consent()`). Both raise `WHV04`. It also raises
`WHV03` for an empty story, the same rule and code submission uses.

**Other functions touched.** `delete_draft_story()` accepts `private` alongside `draft` — choosing
"keep this to myself" must not also take away the ability to throw it away.
`get_content_readiness_queue()` now _excludes_ private stories: readiness measures how close a story
is to publication, so a private one would be permanent, un-closeable noise in a checklist whose job
is to reach zero, and a staff work queue is not where a contributor's private story belongs.
`get_operational_metrics()` needed no change — checked, not assumed: all five of its counts name
their statuses explicitly, so `private` falls outside every one.

**No public read function was modified**, deliberately. A private story fails all three of the
public predicate's independent conditions on its own: `visibility` is `private`, `lifecycle_status`
is `private`, and there is no `granted` consent row to join. The correct change to a public query
here is no change.

### Editing while under review (2026-09-20)

`_revision_is_editable()` was never touched for this one — a `submitted` revision stays frozen,
full stop; `story_revisions_protect_immutable_content()` still needs that to hold for a moderator to
trust what they're reviewing. What contributors actually wanted when they asked to "edit a
submitted story" was a way back to a draft without losing their moderation slot on the resubmit, so
`reopen_submission_for_editing(p_story_id)` composes the two RPCs that already exist for exactly
that shape of problem: `withdraw_unstarted_submission()` (submitted → `withdrawn`, out of the
queue) then `create_next_draft_revision()` (copies the withdrawn revision into a fresh `draft`).
Two functions, one transaction — plpgsql runs the whole body under the caller's transaction, so a
failure partway through leaves the story exactly as it was rather than withdrawn with nothing to
show for it. Both callees already re-derive the caller from `auth.uid()` and re-check ownership and
status themselves (Engineering Rule 2), so `reopen_submission_for_editing()` adds no authorization
logic of its own — the UI only ever decides whether to _show_ the button; the RPC is what actually
enforces who may use it. The `ReopenForEditingButton` component surfaces it in three places: the
editor's not-editable screen for a submitted story, the preview page, and My Stories.

### Story folders (2026-09-30, reworked 2026-10-03, free links 2026-10-13, folders 2026-10-21)

A story is either a **main story** (may have sub stories), a **sub story** (filed under exactly one
main story), or neither — one level only, no depth limit beyond that, no story both has sub stories
and is itself one. The link goes public as soon as it is saved — no review round. This is the third
design for this relationship: a two-level main/sub hierarchy (2026-10-03), then free, undirected,
Obsidian-style links with no hierarchy at all (2026-10-13), and now back to a one-level folder shape
(2026-10-21) after the product owner decided free links made "what belongs under what" ambiguous on
a contributor's own profile. Migrations: `20260930083209_sub_stories.sql` and
`20261003051644_story_level_sub_stories.sql` (the first hierarchy, fully dropped),
`20261013004751_story_links.sql` (the free-link design, also fully dropped) and
`20261021085920_story_folders.sql` (the current design, which converts every existing
`story_links` row into a parent/child pair — the end with more total links becomes the parent, a
tie goes to the earlier `published_at` then the lower id, and a conversion is only applied when it
is one-level-valid — before dropping the link table and its four functions).

- **Where it lives:** `public.stories.parent_story_id` (`uuid`, FK to `stories` `on delete set
null` — deleting a main story orphans its sub stories back to "not in a folder" rather than
  blocking the delete), checked non-self. `stories` has no direct API grants for any role (same as
  always) — every read or write goes through a SECURITY DEFINER function. This is a documented
  exception to Engineering Rule 11 for this one column — see docs/content-governance.md, "Story
  folders go live without review".
- **Writer:** `set_story_parent(story_id, parent_id)`, the only writer; `parent_id = null` removes
  the story from its folder. Requires the caller to **own both** stories (same contributor — not
  the assigned editor, since this skips review and stays the contributor's call), locks both rows
  in id order so concurrent filings on the same pair queue rather than race, and requires **both**
  stories published when setting a parent (not when clearing). Refusals: self (WHV10); not
  found/not yours — one message for both so ids can't be probed (WHV11); the target is itself a sub
  story (WHV13); this story already has sub stories of its own (WHV14); either side not published
  (WHV15). Re-filing a story under a different main story is allowed in one call. WHV16
  ("already linked", a free-link-only concept) stays retired.
- **Owner-scoped reader:** `get_my_story_folders()` — no arguments, scoped to `auth.uid()` via the
  exact same source-kind-partitioned ownership check `list_my_stories()` uses (never
  `contributor_id` alone, which isn't an authorization check). Returns every one of the caller's own
  stories (`id`, `slug`, `title` from the published revision else the current draft,
  `lifecycle_status`, `linkable`, `parent_story_id`). Backs the story folders page
  (`app/(contributor)/my-stories/map/` — route kept, page retitled).
- **Public read:** `get_published_story_family(story_id)`, granted to `anon`. Both ends of the
  relationship pass `_story_is_publicly_visible()` — the same check `get_published_story()` uses —
  every time: an archived, taken-down or consent-revoked story on either end just drops out,
  without `parent_story_id` itself changing. A public story's page shows a "Part of: &lt;main
  story&gt;" breadcrumb (`PartOfStory`) when it's a sub story, and a grid of compact "Sub stories"
  cards (`SubStoryList`/`SubStoryCard`, `components/story/story-family.tsx`) when it has any,
  filling card fields from the contributor's `list_published_stories()` page
  (`matchStoryFamilyCards()`); the family read alone decides which stories appear.
- **Story folders page:** `app/(contributor)/my-stories/map/` — tap-first since 2026-10-30
  (drag-and-drop had no usable phone gesture). "Your folders" lists only main stories that hold
  sub stories; expanding one (a real `<button aria-expanded>`) shows its sub stories with an "Open
  story" link, a "Remove from folder" button behind a confirm dialog, and "Add sub stories". "New
  folder" opens a two-step picker — tap a published, not-itself-filed main story, then tick
  published sub stories that have none of their own (a story in another folder is offered,
  labelled, and adding it moves it). The picker is a `BottomSheet` on phones and an inline panel
  from md up; plain buttons and checkboxes, so keyboard and screen readers need no fallback
  (Engineering Rule 19). Drafts are summed up in one line, never listed. Each ticked story calls
  `setStoryParentAction` in turn, with an optimistic update and per-story rollback on refusal.
- **Verified 2026-10-21** on the hosted dev project inside a rolled-back transaction (not yet
  applied — see docs/implementation-status.md): the full migration runs end to end; the
  `story_links` → `parent_story_id` conversion correctly made "Kakiman" the parent of both "Opotiki
  Trip" and "Trying Something New" (Kakiman had the most total links).
- **Gotcha hit while building the first design:** `_story_is_publicly_visible()` first ended in
  `consent_row is not null`. For a composite, `IS NOT NULL` means _every_ field is non-null, so it
  said "not public" for every story (fixed in `20260930083643_fix_story_is_publicly_visible.sql`,
  now `not (x is null)`). Same family of bug as the three-valued-logic section below.

### Contributor journey (2026-10-29)

One journey map per **contributor**, one pin per **story**
(`20261029091942_contributor_journey.sql`). This replaces the per-revision design
(`story_revision_stops`, `set_revision_stops` / `get_revision_stops` / `get_published_story_stops`),
which was dropped by `20261029100156_drop_story_revision_stops.sql`.

**Order of release (expand/contract), as done for 1.12.0:** the additive migration went live
first; the drop (`20261029100156_drop_story_revision_stops.sql`) was applied only after the 1.12.0
app release, which no longer calls the old functions, was serving production.

The pin lives on `stories` (`journey_label`, `journey_latitude`/`journey_longitude numeric(5,2)`,
all-or-none CHECK, NZ-bounds CHECKs; `stories` has no RLS policies and no grants for
anon/authenticated). Not revision-scoped, so a pin is public the moment it is set — the documented
exception to Rule 11 shared with story folders (`docs/content-governance.md`). Functions:
`set_story_journey_place(story, label, lat, lng)` (authenticated, owner only via `_is_story_owner()`;
a null latitude clears; WHV11 not found/not yours, WHV15 not published, WHV17 not NZ, WHV18 bad
label/out of bounds; no version bump), `get_my_journey()` (the caller's own stories with `pinnable`
and the current pin; trip order) and `get_published_contributor_journey(contributor_id)` (granted to
`anon`; pinned stories passing `_story_is_publicly_visible()`, trip order, max 200;
`parent_story_id` only when the main story is also pinned and visible).

App side:

- `lib/journey/contributor-journey.ts` — pure: Zod-parses RPC rows (numerics may be strings; bad
  rows dropped) and maps them to `JourneyStopView[]` (`buildJourneyStops`): rows without a visible
  pinned parent are main pins; sub pins follow their main pin with `parentIndex` pointing at an
  EARLIER main index. `buildMyJourneyStops` does the same for the contributor's preview.
  `lib/journey/schema.ts` holds the view type (`label`, `storyTitle`, `href`, `parentIndex`) and
  `journeyPlaceSchema` for the server action. The map has no cap on pins.
- `lib/story/journey-queries.ts` — `getPublishedContributorJourney` (cookie-free public client,
  `cache()` per-request dedupe, fail-soft `[]`) and `getMyJourney` (server client, throws).
  `setStoryJourneyPlace` is in `lib/story/mutations.ts`; `storyJourneyErrorKey` in
  `lib/story/rpc-errors.ts`.
- Routes: `/contributors/[slug]` gains Stories | Journey navigation
  (`components/contributor/contributor-profile-tabs.tsx`, the Journey link only when there is at
  least one pin); `/contributors/[slug]/journey` is the new Server Component sub-route (`notFound()`
  for an unknown contributor; NZ only — there is no `/cn` equivalent). A pinned NZ story page
  (`app/(public)/_shared/story-detail.tsx`) shows "See this on <name>'s journey". The in-story map,
  the per-revision editor (`journey-stops-editor.tsx`, `lib/journey/draft.ts`) and the stops on the
  edit / preview / moderation pages are gone.
- `app/(contributor)/my-stories/journey/` — contributor management: `page.tsx` +
  `journey-list.tsx` (the Journey map tab: published journeys only, one card per main story with
  its sub stories, plus the readers' whole-journey preview), `[storyId]/page.tsx` +
  `journey-view.tsx` (one journey: its map first, then Pin on map / Move pin / Remove pin per
  story; the id only picks from the owner-scoped `get_my_journey()`, so anything else 404s) and
  `actions.ts` (`setStoryJourneyPlaceAction`: Zod, signed-in check, ids and ownership re-derived by
  the RPC, logs `story.journey.set` / `story.journey.cleared`, revalidates the profile and journey
  route patterns and the story page; `resolveGoogleMapsLinkAction` moved here from the edit
  actions). `components/story/journey-place-picker.tsx` is the single-point picker (tap, "choose the
  middle of the map", arrow-key nudge, pasted Google Maps link).

Base map: a Google-Maps-style picture, still not a map (no tiles, no live location). The geometry
is real — `lib/journey/nz-map-data.ts` (land rings, lakes, major/secondary roads, ~50 KB, bundled
with the client map) is **generated** by `scripts/journey/extract_nz.py` from Natural Earth 1:10m
(public domain, no attribution required; do not hand-edit — rerun the script) and is excluded from
Prettier/ESLint. `lib/journey/map-paths.ts` projects it once (memoised) with the same
`latLngToPoint` as the stops into SVG path strings and the two main-island polygons that the
display-only pin layout (`pins.ts`) uses for Cook Strait. Colours are `--map-*` CSS variables in
`globals.css` (light + dark, following `data-theme`); strokes use `vector-effect:
non-scaling-stroke` so they stay one on-screen width while the camera zooms. City names
(`cities.ts`, `journey-cities.tsx`) are decorative, `aria-hidden` proper nouns drawn at 1/zoom: tier
2 and the secondary roads fade in with zoom, and `applyMapDetail` (journey-map.tsx) hides a name
whose box a stop marker or the current name chip would cover.

### Public reads

`get_published_story(slug)`, `list_published_stories(...)`, `get_published_story_media(story_id)`
are the only three functions granted to `anon`. Each independently re-verifies every invariant
inside its own body — `visibility = 'public'`, `lifecycle_status = 'published'`,
`published_revision_id` references an `approved` revision of the same story,
`consent_revoked_at is null`, and a currently-valid, revision-matched consent grant exists — rather
than trusting that some other layer already filtered correctly. All three declare an explicit
`returns table (...)` curated shape, never a bare row type, so a future column added to a base table
can't widen the public shape without a deliberate change here. Displayed attribution comes from the
**consent grant's snapshot** (`attribution_type`/`attribution_value`, captured at submission time),
not a live join to `contributors` — a private contributor's story still shows their chosen
attribution text, `contributors.public_status = 'public'` only controls whether a clickable
`contributor_slug` link is included. `total_expense_nzd_cents` is returned as the exact
contributor-reported figure (self-disclosed for publication, not sensitive account data); cost-band
_filtering_ is deferred to Prompt 5 rather than inventing bucket thresholds now.
`list_published_stories()`'s `p_limit` is hard-clamped server-side to `[1, 50]`.

### Staff reads are role-shaped, not combined

`get_story_for_editor(story_id)` (assigned editor or admin) includes `story_revision_editor_notes`
and never `moderation_action_notes`; `get_story_for_moderator(revision_id)` (moderator or admin)
includes `moderation_actions`/`moderation_action_notes` and never editor notes — a deliberate split
so a role never receives another role's private material by default, with no third combined
function that could quietly bypass the separation. `get_moderation_queue()` is scoped to
`revision_status = 'submitted'` only — not `awaiting_approval` (contributor pre-submission review),
which moderators have no documented need to see. `current_consent_state(story_id)` is authorized by
relationship (`_is_story_owner()` or a staff role), not merely by being signed in, and returns a
named composite type (`consent_state`) rather than the base table's row type.

### Deletion policy

No hard-delete path for any story-domain row in this phase — structural parent/child foreign keys
(`story_revisions.story_id`, every per-revision/media/consent child) are `on delete restrict`,
explicit rather than left as an implicit default, since nothing is designed to delete a story.
Removal from public view is `archive_story()` or the automatic archive that
`revoke_publication_consent()` performs. Every actor/staff-identity foreign key
(`created_by`/`updated_by`/`recorded_by`/`moderator_id`/`handled_by`/`reporter_id`) is nullable with
`on delete set null`, so deleting an `auth.users` row never blocks on a story-domain row — matching
the fix already applied to `contributors.linked_user_id` in Prompt 2.

### A real bug class found during live verification: SQL three-valued logic

`tests/integration/story-rls.integration.test.ts`'s very first ownership test ("another user cannot
read or edit the private draft") caught a genuine authorization bypass: `assigned_editor_id` and
`contributors.linked_user_id` are both nullable columns, and an expression like
`v_story.assigned_editor_id = auth.uid()` evaluates to `NULL` (not `false`) when the column is
`NULL`. `false OR NULL` is also `NULL`, and PL/pgSQL's `IF NULL THEN ... END IF` does **not**
execute the branch (only `TRUE` does) — so
`if not (owner_check or assigned_editor_id = auth.uid()) then raise exception ... end if;` silently
skipped the raise for _every self-service story_ (where `assigned_editor_id` is always null),
regardless of who was calling, letting any signed-in stranger overwrite another contributor's draft.
`has_role()` and `_is_story_owner()` were never affected — both are defined with `exists(...)`,
which always returns a real boolean. Fixed by wrapping every such comparison in
`coalesce(..., false)`, in every function that had the pattern (found and fixed in
`20260803091100_fix_nullable_actor_boolean_logic.sql`). A second, related bug in the same debugging
session: `moderate_revision()`'s approve path set `lifecycle_status = 'published'` but never set
`visibility = 'public'` (which defaults to `'private'` and had no other writer anywhere), so no
story could ever actually satisfy the public-read functions' invariant checks even once approved —
fixed in `20260803091200_fix_publish_sets_visibility.sql`. A third bug — PL/pgSQL's `RETURNS TABLE`
column names are implicit variables in the whole function body, so a bare `where slug = p_slug`
inside a function that `returns table (slug text, ...)` is ambiguous (`42702`) — was fixed in
`20260803091000_fix_returns_table_column_ambiguity.sql`. All three were only discoverable by
actually calling the functions over the real Auth/PostgREST API with real sessions, not by
reviewing the SQL text — the exact reason the integration suite (not just manual review) is part of
this phase's Definition of Done. See
[docs/implementation-status.md](implementation-status.md) "Prompt 3 detail" for the full account.

### RLS integration test setup

`tests/integration/story-rls.integration.test.ts`, run via `npm run test:rls` (not part of
`npm run verify`/default `vitest run` — real network calls to the real linked hosted dev project, no
Docker needed unlike the local stack). Fail-closed: refuses to run unless
`SUPABASE_RLS_TEST_URL`/`_PROJECT_REF`/`_PUBLISHABLE_KEY`/`_CONFIRM` and five accounts' credentials
are all set in `.env.test.local` (gitignored, separate variable namespace from the app's runtime
`NEXT_PUBLIC_SUPABASE_*` vars so it can never silently inherit whatever `.env.local` points at); the
URL must contain the configured project ref; `SUPABASE_RLS_TEST_CONFIRM` must exactly equal
`i-confirm-${ref}-is-a-disposable-dev-project` (forces typing the specific ref, so a stale
confirm value can't be silently reused against a different project later). Runs serially
(`tests/vitest.rls.config.ts`, `fileParallelism: false`) since several scenarios deliberately share the
fixed accounts and the one-active-draft-per-story lock.

**Fixed pool of five pre-created, pre-confirmed accounts** (owner, other, editor, moderator,
admin) — not signed up fresh per run. This is a deliberate, one-time manual setup, not an oversight:
the linked dev project has email confirmation **on** (established during Prompt 2), so a freshly
signed-up disposable account can never obtain a session; a fixed, already-confirmed pool sidesteps
that instead of asking the project to disable a real security control for the sake of a test. To
set up: create five accounts (via the app's sign-up flow, confirming each), then, as an existing
admin (or once via direct SQL for the very first admin), call
`admin_set_user_role(user_id, 'editor'|'moderator'|'admin')` for three of them. Populate
`.env.test.local` with their emails/passwords plus the four connection vars above (see
`.env.local`'s sibling — never committed, never `.env.example`). Per-run uniqueness comes from
randomizing the **data** these accounts create (`rls-test-<random>-...` slugs/titles), not the
accounts.

**Cleanup runs automatically after a passing run** (changed 2026-08-16 — it was manual-only before):
`scripts/rls-test-cleanup.sql` (run via `npm run test:rls:cleanup`, which reuses the exact same
fail-closed guard) deletes, in the dependency order the domain's `on delete restrict` foreign keys
require, every row belonging to a story matching EITHER of two signals: a slug matching `rls-test-%`,
or ownership by one of the fixed `@whv-compass-test.example` test accounts. (The second signal was
added the same day, after `/stories/new` stopped letting a caller's title reach
`_generate_story_slug()` at creation time — see that migration's own note in the script — which broke
the first signal for anything created through the real "New Story" page and renamed afterward, e.g.
`tests/e2e/cross-contributor-access.spec.ts`. Both signals only ever match disposable test data; no real
contributor can own that email domain.) `package.json` wires that command as npm's `posttest:rls`
hook, so a **successful** `npm run test:rls` tears itself down; a **failing** run does not (npm skips
`post*` hooks on a non-zero exit), leaving the broken run's data in place for debugging. Running it by
hand still works unchanged.

Why it changed: the suite publishes its fixture stories, nothing removed them between runs, and
"remember to run cleanup" did not hold — the public `/stories` listing and landing page eventually
carried 204 `rls-test-%` stories against 12 real ones. The guard, the `rls-test-%` scoping, and the
separately-gated full-truncate path are all unchanged, which is what makes automating it safe.

A commented-out full-truncate fallback exists for a dev project that's drifted beyond scoped cleanup,
gated by a second explicit env var (`SUPABASE_RLS_TEST_CONFIRM_FULL_TRUNCATE`). Neither path touches
`auth.users`/`profiles`/`user_roles`/`contributors` — the fixed account pool must survive every
cleanup run.

The suite's disposable `regions`/`destinations`/`work_types`/`tags` fixtures **are** deleted by the
scoped path (by the same `rls-test-%` slug prefix), and since 2026-08-16 they are also created with
`active = false`, so even between runs they never reach a user-facing dropdown — every such list
(`lib/story/active-lookups.ts`, `lib/story/public-queries.ts`) filters on `active = true`. That
belt-and-braces matters because the earlier "lookup-table growth is a trivial, accepted cost"
assumption turned out to be wrong: real contributors were being shown five copies of "RLS Test Tag A"
in the story editor's tag suggestions and the public `/stories` filter.

## Local vs. hosted Supabase development

**Docker is not available in this environment**, so the local CLI stack (`supabase start`) has not
been run or verified here. As of Prompt 2, this project is actively using the **hosted development**
path instead: since 2026-11-13 it is linked to project `yzaonhjieupxyrmbienf` (`supabase link
--project-ref yzaonhjieupxyrmbienf`), with all migrations applied via `supabase db push` and reviewed
with `--dry-run` first each time. `.env.local` holds this project's real URL and keys. This hosted
project also serves the live site, so a migration applied here reaches production immediately.
(Until 2026-11-12 the project was `ybhydepjaantkngngvuf`; it was paused when its free-plan
organization went over quota, and its data was moved — see the 2026-11-13 entry in
[docs/implementation-status.md](implementation-status.md). Older entries that name that ref are
historical.) Two supported paths exist in general:

### Local (needs Docker)

```bash
npm run supabase:start      # supabase start
npm run supabase:reset      # supabase db reset — LOCAL ONLY
npm run supabase:stop       # supabase stop
npm run supabase:migration:new -- <name>
npm run supabase:types      # atomic: writes to a .tmp file, only replaces types/database.ts on success
```

### Hosted development project (works without Docker)

Link to a **dedicated Supabase development project — never production**:

```bash
npx supabase link --project-ref <dev-project-ref>
```

Then:

```bash
npm run supabase:types:linked   # supabase gen types typescript --linked --schema public, same atomic write
```

Rules, enforced by convention (no script does these automatically):

- **Never** run `supabase db reset` against a linked project.
- **Never** auto-run `supabase db push` — migrations are reviewed (`supabase db diff` /
  inspect the SQL) and applied manually and deliberately: `supabase db push`.
- The project ref and any keys stay out of committed files — only in `.env.local` / your shell,
  never `.env.example`.

### Database backups (2026-11-21)

The hosted project is also the live site's database, and the free plan has no backups you can
restore yourself, so backups are taken by hand to the external SSD:

```bash
npm run backup:db   # scripts/backup-db.sh
```

- **What it writes:** one `pg_dump` custom-format file,
  `kakinotes-db-<project-ref>-<UTC timestamp>.dump`, and a `.sha256` beside it, in
  `/Volumes/Fred punya/Mac archive/KakiNotes backups/db/` (override with `KAKINOTES_BACKUP_DIR`).
  It holds schema and data for every schema the `postgres` role can read — `public`, `auth`
  (users), `storage` (object rows only). **Image files are not included:** contributor photos
  live in their own Google Drive, and editorial images in Supabase storage need a separate copy.
- **Read-only:** `pg_dump` runs in one read-only transaction; nothing is written to the database.
- **Checks before keeping a dump:** the SSD must be mounted (it never falls back to the internal
  disk), `pg_dump` must be 17+ (server is Postgres 17; Homebrew `libpq` is used), and
  `pg_restore --list` must read the file and find data for `public.stories`,
  `public.story_revisions` and `auth.users`. A failed run leaves no partial file.
- **Connection:** the session pooler URL from `supabase/.temp/pooler-url` (written by
  `supabase link`, gitignored, no password in it), or `KAKINOTES_DB_URL`.
- **Password:** never in a file. Store it once in the macOS Keychain (Supabase dashboard →
  Project Settings → Database → reset the password if you don't have it):

  ```bash
  security add-generic-password -s kakinotes-db -a postgres -w
  ```

  `KAKINOTES_DB_PASSWORD` in the shell overrides it for one run.

- **When:** before every `supabase db push` (migrations hit the live site at once) and at least
  weekly. Dumps are about 1 MB; none are deleted automatically.
- **Restoring** (into a fresh project or a local stack — never over the live one without a plan):
  `pg_restore --list <file>` to inspect, then
  `pg_restore --no-owner --dbname=<target url> --schema=public --data-only <file>` after the
  target has had the repo migrations applied. Restore `auth` data the same way with
  `--schema=auth` before `public`, since `public` rows reference `auth.users`.

## CI and releases

### Branch model

- `main` is the integration branch. Feature branches merge into it via PR.
- `release` is the production branch. Ship by merging `main` into `release`.
- Version tags (`v0.2.0` and so on) live on `release`, not `main`.

### CI (`ci.yml`)

Runs on every PR into `main`/`release`, and on every push to `main`/`release`. Concurrency is
scoped per branch/PR, so a newer push cancels an older run in progress.

The job runs `npm ci` then `npm run verify` — the exact same single gate used locally, so CI can
never drift from what "done" means on your machine. Node version comes from `.nvmrc`, via
`actions/setup-node`.

Two repository secrets are required: `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Both must point at the **development** Supabase project.
They're needed because `next build` (part of `verify`) prerenders `app/sitemap.ts`, which reads
published stories and contributors from Supabase with no try/catch — an unreachable project fails
the build. Both values are public and browser-safe. `SUPABASE_SERVICE_ROLE_KEY` is never set in CI
(Engineering Rule 1) — nothing `verify` runs needs it. `NEXT_PUBLIC_SITE_URL` is hard-coded to
`http://localhost:3000` in the workflow; it doesn't need to be a secret.

Playwright e2e (`verify:full`) does **not** run in CI yet. It needs a seeded live project and that
project's service-role key in secrets, which don't exist yet. Tracked as future work below.

### Hosting (KakiHub-Server, since 2026-12-07)

Production (`notes.kakihub.my`) runs on **KakiHub-Server**, a home TV box (Allwinner H6 arm64,
3 GB RAM, Armbian, CPU capped at 1080 MHz on 2 cores by `MAX_SPEED` in `/etc/default/cpufrequtils`,
which Armbian's `armbian-hardware-optimization` applies at boot (OWNER DECISION 2026-12-10, once only
2 cores run; it was 720 MHz on 4 cores 2026-12-09 → 12-10, backups `cpufrequtils.bak-2026120{9,10}`;
measured on 2026-12-10 at 1080 MHz: idle 78–81 °C as at 720 MHz, a photo-heavy burst 91 °C against
87 °C, with the kernel itself throttling to 888 MHz; 6 h without a shutdown through the afternoon), idles hot at 67–89 °C and up to 103 °C on hot days even at 720 MHz,
shuts down at 105 °C — it did twice on 2026-12-08, the second time at 13:44 while idle), reached
only through its Cloudflare Tunnel `tx6`. Before that it ran on Fred's Mac (2026-11-28 → 12-07,
`~/KakiNotesHost` + the "KakiNotes Switch" app + tunnel `kakinotes`), and before that on Vercel.

- **Image.** `.github/workflows/server-image.yml` builds a `linux/arm64` image from the
  `Dockerfile` on a native GitHub arm64 runner on every push to `release` (and, started by
  `release.yml` through `workflow_dispatch`, for the version-bump merge, which no push event
  reaches; see the gotchas under "Versioning"), smoke-tests that
  `/offline.html` answers, then pushes `ghcr.io/fr4d96/kakinotes:<full sha>` and `:release`
  (public package). Only the `NEXT_PUBLIC_*` values are baked in, from the same two CI secrets;
  server secrets never enter the image (Engineering Rule 1). The box never builds: a Next.js build
  there would run it flat out for many minutes.
- **On the box.** `/opt/kakinotes/compose.yaml` runs container `kakinotes` on `127.0.0.1:3200`
  (`mem_limit` 1200m). `/opt/kakinotes/app.env` (root, `chmod 600`) holds the runtime secrets,
  including `TRUSTED_CLIENT_IP_HEADER=cf-connecting-ip`. `/opt/kakinotes/.env` holds only
  `KAKINOTES_TAG`, the running release commit. All data stays in Supabase and Google Drive. The image keeps a disk cache of published photos at `/var/cache/kakinotes-media`
  (`MEDIA_CACHE_DIR`, capped by `MEDIA_CACHE_MAX_MB`, default 4096); it is only a copy, so losing
  it costs speed, never data. Since 2026-12-07 it lives on the box's SD card: ext4, label
  `kakiphotos`, mounted at `/mnt/sdcard` by `/etc/fstab` with `nofail` (the box boots without it;
  the cache then falls back to the container), and `compose.yaml` mounts
  `/mnt/sdcard/kakinotes-media` (owned by uid 1000, the image's `node` user) there. Backups of the
  old files: `/etc/fstab.bak-2026-12-07`, `/opt/kakinotes/compose.yaml.bak-2026-12-07`. Measured
  that day: a card-size photo took 4.3 s from Drive, 0.28 s from the card. To fill or refill the cache (say,
  after replacing the card), copy `scripts/server-media-cache-warm.sh` to `/root/media-warm/warm.sh`
  on the box and start it with `systemd-run --unit=kakinotes-media-warm --nice=10 --collect
/root/media-warm/warm.sh`; it crawls the sitemap as an anonymous reader, pauses above 92 °C, and
  logs to `/root/media-warm/warm.log`.
- **Updates are manual.** The KakiHub Server panel checks `release` and shows an Update badge; its
  Install button runs `/usr/local/sbin/kakinotes-pull-guard.sh` (downloads one layer at a time,
  refuses to start at 85 °C or hotter, stops above 95 °C and resumes below 85 °C, gives up if that
  takes more than 10 minutes, logs to `/root/kakinotes-guard/`; the panel shows "failed: too hot …"
  for both refusals, through `/usr/local/sbin/kakihub-kn-install`; backups `*.bak-20261209`) and then
  `/usr/local/sbin/kakinotes-update.sh`, which switches only if the new version answers and
  otherwise rolls back. `kakinotes-update.timer` exists but is disabled on purpose. While
  `/etc/kakihub/hold/kakinotes` exists, nothing installs.
- **Why the guard.** The first, unguarded pull (2026-12-07) froze the box, and the freeze left a
  half-written base layer (a 0-byte `docker-entrypoint.sh`, "exec format error") that later pulls
  reused. After any hard freeze during a pull, delete the image (`docker rmi` + `docker image
prune -a`) before pulling again.
- **Install speed (2026-12-08).** Measured on 4.15/4.16: the old `Dockerfile` copied the whole
  built checkout as one layer (639 MB unpacked, 170 MB gzip), 518 MB of it `node_modules`, so
  every release re-downloaded and unpacked all of it. Pull + unpack took about 5.5 min with the box
  cool (2026-12-07 23:11 → 23:17, load 3.7, 88 °C), and when it went past 95 °C the guard killed
  the pull and lost the whole layer, because a half-downloaded layer isn't kept. Now the image has
  a `deps` stage (`npm ci --omit=dev`, depends only on `package.json`/`package-lock.json`) copied
  in as its own layer before the app layer, so a release that doesn't change dependencies changes
  only the app layer (`.next`, `assets`, source, about 120 MB unpacked). Measured on 4.17.0: the
  node_modules layer is 140.6 MB and the app layer 29.8 MB (gzip), against one 170 MB layer before.
  The layer cache is the registry tag `ghcr.io/fr4d96/kakinotes:buildcache`, not the GitHub
  Actions cache: with the Actions cache every run rebuilt the deps stage anyway, so the
  node_modules layer got a new digest each release (seen on 4.17.0) and the box downloaded it
  again. Layers are gzip (a zstd setting had no effect and was removed). Keep the layer order that way: put anything new that rarely changes in an earlier layer, never in the final `COPY`. The
  node_modules layer is downloaded again when dependencies change, or when the
  `node:24-bookworm-slim` base moves.
  Press Install only after the Server image run is green: earlier, the guard retries for about
  3 minutes and then fails with "couldn't download".
- **480 MHz while installing (owner decisions 2026-12-08, 480 since 2026-12-09).** Every app update
  on the box (KakiNotes and KakiBudget, from the panel or a timer) runs at 480 MHz, the lowest step,
  and goes back to the normal cap (`MAX_SPEED` in `/etc/default/cpufrequtils`, 720 MHz) when it
  ends, failed or not.
  `/usr/local/sbin/kakihub-install-cap on|off UNIT` does it, and it waits until no other install is
  running before restoring. It's wired in as `ExecStartPre`/`ExecStopPost` through drop-ins
  (`/etc/systemd/system/{kakibudget,kakinotes}-update.service.d/install-cpu-cap.conf`) and through
  the `systemd-run` line that starts `kakinotes-install` in `/usr/local/sbin/kakihub-ctl` (backup:
  `kakihub-ctl.bak-20261208`). A new app's updater needs the same two lines, and its unit added to
  `UNITS` in the helper. The 4.16.0 Install ran this way (minus the helper): 12:43:20 → live at
  12:47:59, peak 84.7 °C. The 09c9ab5 Install (2026-12-09, 720 MHz, the one-off 170 MB download):
  09:39:08 → live 09:44:45, peak 95.2 °C, one 16 s pause.
- **Why it runs hot even when idle (measured 2026-12-10).** The TX6 feeds the CPU and GPU a fixed
  1.135 V (`regulator-fixed`, `vdd-cpu-gpu`), while the 480 MHz step needs only 0.82 V, and the
  kernel has no cpuidle driver, so idle cores stay powered and leak heat. Lowering the clock
  therefore saves little. The app itself also bursts to a full core when readers fetch many photos
  (12:57–13:04 that day: 86–87 °C).
- **Only 2 CPU cores (since 2026-12-10, owner decision).** `kakihub-cpu-cores.service` (enabled,
  before Docker) switches cores 2 and 3 off at boot; an offline core is powered down. Measured:
  about 8 °C cooler at idle (86 → 78 °C within a minute). Installs and builds are slower. Undo:
  `systemctl disable --now kakihub-cpu-cores.service`.
- **Hardware watchdog (since 2026-12-09, owner OK).** `/etc/systemd/system.conf.d/watchdog.conf`
  sets `RuntimeWatchdogSec=15s` on the `sunxi-wdt` chip (16 s maximum), so a hard freeze reboots
  the box by itself. On 2026-12-08 it overheated at 13:44 while idle and the restarts that afternoon
  froze until a power-cycle the next morning. `/var/log` is in RAM (armbian-ramlog), so a freeze
  loses the journal since the last sync; the guard's own logs in `/root/kakinotes-guard/` survive.
- **Rollback to the Mac.** On the Mac: `~/KakiNotesHost/control.sh on`, then
  `cloudflared tunnel route dns --overwrite-dns kakinotes notes.kakihub.my`.

### Hosting (Vercel, historical)

Paused 2026-11-27; kept for reference. Deployment is configured in the Vercel dashboard, via its GitHub integration. The one
Vercel-specific file is `vercel.json`, which sets the Ignored Build Step (see "Skipped deployments"
below). One-time setup:

1. Import the GitHub repo into Vercel.
2. Set Production Branch to `release`.
3. Add env vars in Vercel project settings, Production environment: `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL` (the real public domain), and
   `SUPABASE_SERVICE_ROLE_KEY` (production project, server-only — never expose this to the browser,
   Engineering Rule 1).
4. Optionally turn off preview deployments for other branches, if the per-branch preview URLs
   aren't wanted.

Every deploy gets its own immutable URL, and the project's fixed domain always points at whichever
deploy is currently "production" — that's what makes one-click rollback in the Vercel dashboard
work: rolling back just repoints the domain at an older immutable deploy.

Vercel does **not** wait for GitHub checks before deploying, and nothing else gates a deploy on
CI either. See "Branch rulesets" below for what the repo does enforce, and why required status
checks were deliberately left off.

#### Skipped deployments

`vercel.json` runs `scripts/vercel-ignore-build.mjs` before each build. It skips the deployment
when everything changed since the branch's last successful deployment is docs, the changelog,
`.github/`, or only the version number in `package.json`/`package-lock.json`. Each production
deployment empties the CDN's photo cache, so the release bot's version bump and the changelog
rewrite used to make every photo be fetched from Drive and resized again for nothing.

Anything unclear builds: no previous deployment, a commit the shallow clone doesn't reach, or any
git error. A skipped deployment shows as "Canceled" in Vercel and still counts toward the deployment
quota. A quick release may still build twice, if the code build hasn't finished when the bump
arrives. To force a deployment (for example after changing an environment variable), use Redeploy
in the dashboard and untick "Use project's Ignore Build Step".

### Branch rulesets

Two repository rulesets are active, one per branch: `protect-main` and `protect-release`. Each
enforces exactly two rules, and neither has a bypass list:

- `deletion` — the branch cannot be deleted.
- `non_fast_forward` — the branch cannot be force-pushed.

That is all of it. `verify` is deliberately **not** a required status check on either branch. A
required check blocks direct pushes as well as merges: a fresh merge commit has no check results
yet, so `git merge main && git push` into `release` would be rejected outright. Requiring the check
would therefore force every change through a pull request, which is not how this repo ships (see
"Day-to-day flow" below). CI still runs on every push and PR — it reports, it just does not gate.

Force-push protection is the rule that earns its keep on `release`: a rewritten history there
desyncs `.github/.release-please-manifest.json` from the real git tags, and release-please would
then compute the next version from commits that no longer exist.

Neither rule affects the release bot — it only ever merges a PR and pushes a tag — so the GitHub
Actions app needs no bypass entry. That changes if you ever do require `verify` on `release`; see
the gotchas under Versioning.

Check what is actually in force (not just what exists) with:

```bash
gh api repos/<owner>/<repo>/rules/branches/main
```

### Versioning (`release.yml`, release-please)

On every push to `release`, `release.yml` runs [release-please](https://github.com/googleapis/release-please-action).
It reads the Conventional Commit messages since the last tag — `feat:` bumps minor, `fix:` bumps
patch, and (per `bump-minor-pre-major` in `.github/release-please-config.json`) breaking changes bump minor
too, while the version stays below 1.0. It prepares a `chore(release): x.y.z` commit containing
the `package.json`/`package-lock.json` version bump and an updated `CHANGELOG.md`.

release-please can only deliver that commit as a pull request, and nobody needs to review a version
number, so the workflow merges the PR itself in the same run and then calls release-please a second
time (with `skip-github-pull-request`) to create the git tag (`v0.2.1` — no component prefix, per
`include-component-in-tag: false`) and a GitHub Release with notes. From the outside there is no PR
to click: push to `release`, and a minute later the tag and Release exist. The current tracked
version lives in `.github/.release-please-manifest.json`.

Four gotchas worth knowing:

- The bump PR is created and merged with the default `GITHUB_TOKEN`, so GitHub runs no workflows
  for it — no CI on the PR, and no CI or Release run for the merge push. That's fine: it only ever
  touches version fields and the changelog, and the tag is cut inside the same run. It does mean
  no server image would ever be built for the merge commit, which is the tip of `release` until
  the next human push: an Install pressed in that window failed with "couldn't download <sha>"
  (4.18.0, 2026-12-12). So `release.yml`'s last step starts `server-image.yml` itself with
  `gh workflow run` (`workflow_dispatch` is the one event `GITHUB_TOKEN` may trigger; the job
  holds `actions: write` for it). Vercel does
  still see the merge push (its webhook is not subject to that rule), but normally skips it: see
  "Skipped deployments".
- If you add branch protection to `release` that requires the `verify` check, the bot's merge will
  be blocked, because the PR never gets a check. Use a repository ruleset and put the GitHub Actions
  app on its bypass list, or require the check on `main` only. The rulesets in place today require
  no checks at all, so this does not bite — see "Branch rulesets" above before changing that.
- `CHANGELOG.md` is generated by release-please and listed in `.prettierignore`, so `verify` does
  not fight its formatting. Do not hand-edit it.
- The version bump lands on `release`, not `main`. Merge `release` back into `main` after each
  release (`git checkout main && git merge release`) to keep `package.json` in sync everywhere.

Also: the very first run has no previous tag to read from, so the first changelog will list every
Conventional Commit in the project's history, not just the ones since some earlier release.

### Day-to-day flow

1. Feature branch → PR → `main`. CI (`verify`) must pass before merge.
2. When ready to ship, merge `main` into `release` and push. CI runs; Vercel deploys; the Release
   workflow merges the version bump and creates the tag and GitHub Release on its own.
3. Merge `release` back into `main`.

### One-time setup checklist

- Create the `release` branch from `main`: `git checkout -b release main && git push -u origin release`.
- Add the two CI secrets (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  pointing at the development project).
- Set up Vercel as described above.
- Create the two branch rulesets described under "Branch rulesets" — deletion and force-push
  blocked on `main` and `release`, no required status checks.

## Environment variables — who reads what

- `npm run dev` / `build` / `start`: read `.env.local` (untracked), copied from `.env.example` and
  pointed at a dedicated Supabase **development** project.
- Vitest: unit tests never make a live Supabase call — Supabase modules are mocked at the import
  boundary (see `lib/auth/contributor-guard.test.ts` for the pattern: test the pure decision
  function, not the Server Component that calls Supabase).
- Playwright: the smoke spec only visits public routes, which never call Supabase (see
  "Authentication boundaries" above), so it runs fine against whatever `.env.local` has — even
  well-formed placeholder values — without a live network call.
- `tests/integration/*.integration.test.ts` (currently just the story-domain RLS suite): explicitly
  named/tagged as integration tests, excluded from `tests/vitest.config.ts`'s default include, run only via
  `npm run test:rls` with its own `.env.test.local` — see "RLS integration test setup" above.

## Google Drive connection (slice 1 — connect/disconnect only)

Full design: `docs/google-drive-integration.md`. This slice only lets a contributor link/unlink
their Google Drive from Account settings — no image upload or read path changes yet.

- `supabase/migrations/20261007053505_drive_connections.sql` — `contributor_drive_connections`
  (encrypted refresh token + IV/auth tag/key version, display email, status). RLS enabled with zero
  policies and table grants revoked for `anon`/`authenticated` — same "enable RLS, grant nothing"
  shape as `notifications`. The only exposed read is `get_my_drive_connection_status()`, a
  `SECURITY DEFINER` function whose `RETURNS TABLE` has no token column at all, so it cannot be
  made to leak one regardless of how it's called.
- `lib/env.server.ts` — `getDriveEnv()` (same shape as `getAdminEnv()`) plus `isDriveConfigured()`,
  which returns `false` instead of throwing when the four `GOOGLE_DRIVE_*` vars are absent, so a
  deployment with no Drive credentials configured (e.g. a fresh Vercel preview) just hides the
  Connect button instead of crashing the Account page.
- `lib/drive/token-store.ts` — the only module allowed to read/write
  `contributor_drive_connections` or import `lib/supabase/admin.ts` for it (AES-256-GCM encrypt/
  decrypt, a fresh random IV per call). Enforced by the `no-restricted-imports` allowlist in
  `eslint.config.mjs`, mirroring the existing `lib/story/image-pipeline.ts` entry. Only the rest of
  `lib/drive/**` and the `app/(contributor)/account/drive/*` routes/actions may import
  `token-store.ts` itself — a second, narrower allowlist entry.
- `app/(contributor)/account/drive/connect` and `/callback` (Route Handlers) — the OAuth flow,
  `drive.file` scope only, CSRF `state` in a short-lived httpOnly cookie, server-to-server token
  exchange. Both re-derive the signed-in user server-side rather than trusting anything in the
  query string (Rule 2); `proxy.ts`'s existing `/account/:path*` matcher already redirects a
  signed-out visitor away before either handler runs.
- **Mandatory for contributors (2026-11-13).** `lib/auth/drive-binding-guard.ts#mustConnectDrive`
  (pure) and `lib/auth/drive-binding.ts#callerMustConnectDrive` (server wrapper) decide whether the
  caller must connect Drive first: only when Drive is configured on the deployment, never for
  editor/moderator/admin, otherwise until there is an active connection. The `(contributor)`
  layout redirects to `/connect-drive` (`app/(onboarding)/`), outside that group so it can't loop.
  The database repeats the rule as the real guarantee: trigger
  `story_media_require_drive_for_contributors` refuses a Supabase-backed photo from a signed-in,
  non-staff, self-submitted owner with no active connection (`drive_required`).
- `app/(contributor)/account/drive/actions.ts` — the disconnect Server Action: requires an explicit
  confirmation field (Zod), best-effort revoke at Google, then deletes the local row via
  `token-store.ts`.
- **Applied 2026-10-07** to the linked development project through the Supabase MCP, so the local
  file was renamed from `20261007051136` to the version the MCP recorded (`20261007053505`).
  `db push` couldn't be used: the shared dev database already holds migrations from unmerged
  branches (`feat/landing-country-cards`, `feat/itinerary-builder`, and the raw-original retention
  task), so it aborts with "remote migration versions not found". `types/database.ts` was
  regenerated, but only the `contributor_drive_connections` table and
  `get_my_drive_connection_status` function were kept; the other branches' tables and functions
  were left out on purpose.

## Drive upload (slice 3, server)

Full design: `docs/google-drive-integration.md` sections 3–6. This round is server, database, and
proxy only — no editor UI wires into it yet (Round B wires `components/story/
image-upload-manager.tsx`). Builds on the slice-1 connection table and `lib/drive/token-store.ts`
above.

- `supabase/migrations/20261007063355_story_media_drive_backend.sql` — **written, never applied to
  any database**, per this task's instructions. Adds `story_media.storage_backend` (`text`, default
  `'supabase'`, `check in ('supabase','google_drive')`), `drive_processed_file_id`, `drive_folder_id`;
  drops `private_storage_path`'s `not null`; adds `story_media_backend_consistency` (a `supabase` row
  keeps today's exact shape, a `google_drive` row has no Supabase storage path of any kind) and
  replaces `story_media_processed_fields_require_processed_or_later` (20260804090000) with a
  backend-aware version, since the original version required `processed_private_storage_path` on
  every processed-or-later row, which a `google_drive` row can never satisfy. Four RPCs:
  `begin_drive_media_upload` (reserves a `story_media` row with no storage path, independently
  re-checking for an active Drive connection), `authorize_drive_media_finalize` (an authorize-only
  pre-check, so a caller with no edit rights never reaches a single Drive API call),
  `finalize_drive_media_upload` (records an already-processed-and-uploaded derivative, walking
  `processing_state` through `uploaded -> processing -> processed` as three ordinary updates under
  the existing transition trigger), and `get_drive_media_for_proxy` (the proxy route's one lookup —
  returns zero rows for a non-existent id, a `supabase`-backend row, or an unauthorized
  `google_drive` row, all indistinguishable from each other). A 30-minute reservation-expiry window
  (design doc Decision Q12) is checked against `created_at`, not a separate column.
- `lib/drive/drive-client.ts` — plain `fetch` calls to the Drive v3 REST API (no new dependency this
  round): fresh-access-token refresh (delegates to `token-store.ts`, marks a connection
  `refresh_failed` on `invalid_grant`), find-or-create the contributor's `Kakinotes` folder and
  `Kakinotes staging` subfolder, start a resumable upload session (always sending `Origin` from
  `GOOGLE_DRIVE_OAUTH_REDIRECT_URI`'s own origin — the 2026-10-07 CORS spike's rule — never from the
  incoming request), file metadata/download/multipart-upload/permanent-delete. The only module
  outside `lib/drive/token-store.ts` itself allowed to import it directly (already true under
  `eslint.config.mjs`'s existing `lib/drive/**` allowlist entry — no ESLint change was needed for
  this slice).
- `lib/story/drive-sync.ts` — `beginDriveMediaUpload`/`finalizeDriveMediaUpload`, the Drive-mode
  siblings of `lib/story/mutations.ts`'s upload functions. Does **not** import `lib/supabase/
admin.ts`; DB writes go through the RPCs above on the caller's normal session client. Finalize's
  order is fixed: authorize (no Drive call yet) -> fetch real Drive metadata and reject on any
  mismatch (wrong reservation/stage/parent/size — nothing downloaded or deleted) -> download ->
  `lib/story/image-pipeline.ts#processImageBytesInMemory` -> upload the derivative -> record via RPC
  -> only then permanently delete the raw staging file. If recording fails after the derivative is
  already uploaded, the derivative is deliberately left in place (never a best-effort delete from an
  already-failing request) and the raw staging file is also left for a future cleanup sweep (slice
  4, not built this round) — the function re-throws rather than claiming success.
  `export const maxDuration = 60` (seconds): this repo configures no `maxDuration` anywhere else
  (checked `next.config.ts`/root `vercel.json` — neither exists); 60s needs no plan upgrade on any
  current Vercel tier and matches Decision Q10 exactly.
- `lib/story/image-pipeline.ts` — one new function, `processImageBytesInMemory`, added at the end of
  the file (additive only, since another in-flight task is editing the rest of this module). Bytes
  in, processed bytes + metadata out, reusing `sniffImageMimeType`/`encodeJpegUnderBudget`/the
  `MAX_*` constants `processStoryMedia` already uses — no DB write, no storage write, no admin
  client of its own.
- `lib/story/image-url.ts` — `getImageUrl(media)`, next to `lib/story/public-image-url.ts`. For a
  `supabase` row, calls `getPublicImageUrl()` with the exact same argument today's code already
  passes (proven byte-identical by a test); for a `google_drive` row, returns `/media/{id}`. Not
  wired into any call site yet — that is Round B.
- `app/media/[mediaId]/route.ts` (Node runtime) — the proxy. Validates the id as a UUID, calls
  `get_drive_media_for_proxy` on the caller's own session client, 404s identically for "not found"
  and for a `supabase`-backend row, fetches bytes from the owning contributor's Drive via
  `lib/drive/drive-client.ts`, and streams them back. For `?w=640|1080` it calls
  `get_drive_card_for_proxy` instead (which calls `get_drive_media_for_proxy` and adds the stored
  card-size copy from `story_media_card_sizes`), serves that small WebP after a SHA-256 check, and
  falls back to download-and-resize on no row, a Drive error or a hash mismatch; the copies are
  written by `lib/story/drive-sync.ts` into the story folder's `Card sizes` subfolder
  (`docs/photo-card-sizes-plan.md`, Option B; backfill: `scripts/drive-backfill-card-sizes.mjs`).
  The owning contributor's token is looked up by
  `token-store.ts`/`drive-client.ts` keyed on the `owner_user_id` (really `uploaded_by`) the RPC
  itself returns — never by anything the client sends — and the RPC only ever returns that column
  for a row it has already authorized, so an anonymous reader can never cause an arbitrary
  contributor's token to be used. `Cache-Control: public, s-maxage=300, stale-while-revalidate=60`
  (7 days plus a `Vercel-Cache-Tag: public-media` purge tag since 2026-11-15, see
  docs/google-drive-integration.md section 5) for a published row (the RPC's `is_published` flag), `private, no-store` for anything a
  contributor/moderator is previewing, `502`/`private, no-store` on a Drive-side failure. Ships no
  placeholder image yet (slice 5, out of scope this round).
- **Update (round A review, 2026-10-07):** the open question above is resolved — `20261007063355_
story_media_drive_backend.sql` (renamed from `20261007055927` after it was applied to the dev
  project; checksum `a00fc5afd2f11470c8fdd64b2de1bf33`, never edit that file again) replaces
  `story_media_approved_path_requires_promoted` with a backend-aware version and teaches
  `finalize_story_publication`/the transition trigger to promote a `processed` `google_drive` row
  directly (no bucket copy, `approved_public_storage_path` stays NULL). `get_published_story_media`/
  `list_published_stories`/`get_story_for_moderator` were also fixed so a published Drive photo no
  longer vanishes from public pages/covers. `lib/story/image-url.ts`'s "not wired into any call site
  yet" note above is now stale — see the Round B section below.

## Drive upload (slice 3, UI and reads)

Full design: `docs/google-drive-integration.md`. This round wires the editor's uploader into Drive
mode and switches every image read site over to `getImageUrl`/`getCardCoverUrl`/`getImageBytes`. New
migration `20261007102405_story_media_drive_upload_mode.sql` — kept separate from the already-
applied `20261007063355` file (never edit an applied migration) — adds `get_story_media_upload_mode`
and a `storageBackend` key on `get_story_preview`'s media jsonb.

- **The server-side mode decision.** `get_story_media_upload_mode(revision_id)` (new RPC) returns
  `'google_drive'` only for a `self_submitted` story's own `owner_user_id` with an active Drive
  connection, `'supabase'` for literally everyone/everything else (no edit rights at all included —
  it never raises). `lib/story/drive-sync.ts#getStoryMediaUploadMode` wraps it, defaulting to
  `'supabase'` on any error. The client (`components/story/image-upload-manager.tsx`) fetches this
  once per revision, on mount, into `uploadMode` state (defaulting to `'supabase'` until it resolves)
  — there is no prop, flag, or query param a browser could set to flip it; the component only ever
  reads what the server decided.
- **Why the import is dynamic.** `image-upload-manager.tsx` loads
  `app/(contributor)/stories/[id]/edit/drive-upload-actions.ts` and `lib/story/drive-upload-client.ts`
  via `import()`, not a static import, even though every other Server Action this component calls is
  static. Those two modules transitively import `lib/story/drive-sync.ts`, which carries `import
"server-only"` — confirmed live that a static import crashes
  `components/story/image-upload-manager.test.tsx` before a single test runs (`server-only` throws
  unconditionally outside Next's bundler, with no allowance for "loaded by a Client Component test").
  A dynamic import turns that into an ordinary rejected promise the mode-check effect already
  catches, keeping the existing test passing with zero edits.
- **Upload flow (Drive mode).** `lib/story/drive-upload-client.ts#beginAndUploadToDrive`: calls
  `beginDriveMediaUploadAction` (which calls `beginDriveMediaUpload` → the RPC reservation →
  `drive-client.ts` opens the resumable session with `Origin` set, per round A) and PUTs the file to
  the returned `sessionUri` in 8 MiB chunks (`uploadFileToDriveSession`, a multiple of Drive's
  required 256 KiB granularity), using `Content-Range` per chunk and resuming from a 308's `Range`
  header rather than assuming the prior chunk fully landed. Only the session URI and the final
  200/201 response's file id ever reach this module — no token. `finalizeDriveMediaUploadAction` then
  runs inside the SAME mutation-queue `enqueue` call the Supabase path's finalize already uses (reads
  `versionRef.current` only when the queued callback executes), so a Drive upload can't race the
  editor's autosave any more than a Supabase one can. Client-side type/size pre-checks are unchanged
  (shared with the Supabase path); no client-side HEIC conversion is needed for Drive mode.
- **HEIC gap found and fixed.** `processImageBytesInMemory` originally only called
  `sniffImageMimeType` (never recognizes HEIC) and never transcoded — fine for the Supabase path,
  where `transcodeHeicUploadAction` already converts HEIC to JPEG before `processStoryMedia` (and,
  for Drive, `processImageBytesInMemory`) ever sees the bytes. Drive mode has no equivalent earlier
  step: `drive-sync.ts` downloads whatever raw bytes the browser PUT to the staging file, so a HEIC
  source would have failed with `unrecognized_image_format`. Fixed in `processImageBytesInMemory`
  itself: it now calls `sniffUploadMimeType` first and, for HEIC, transcodes via the same
  `lib/story/heic.ts#transcodeHeicToJpeg` the Supabase path uses, before the normal decode/strip/
  resize/re-encode steps — proven against the real `sample.heic` fixture in
  `lib/story/process-image-bytes-in-memory.test.ts`.
- **Failure UI.** `beginDriveMediaUploadAction`/`finalizeDriveMediaUploadAction` catch
  `DriveConnectionError` (thrown by `drive-client.ts#getAccessToken` on no/revoked connection or a
  Google `invalid_grant`) and return a translated `driveDisconnected` message
  (`actionErrors.driveDisconnected`, en/zh-CN) instead of the generic failure string; every other
  failure shows today's existing error UI unchanged, since the thrown `Error`'s message is already
  the server's translated string.
- **Quiet note.** `editor.photos.driveNote` ("Photos are saved to your Google Drive.", en/zh-CN),
  shown under the dropzone only while `uploadMode === "google_drive"`.
- **Read sites — all swapped to `getImageUrl`/`getCardCoverUrl`/`getImageBytes`, every supabase row
  byte-identical to before:**
  - `app/(contributor)/stories/[id]/media-actions.ts` (`mintPreviewUrlAction`/`mintPreviewUrlsAction`)
    — now call `lib/story/preview-image-url.ts#resolvePreviewImageUrl`, which checks
    `get_drive_media_for_proxy` first and returns `/media/<id>` for a Drive row instead of attempting
    `mintMediaPreviewSignedUrl` (which would fail outright — no `private_storage_path` to sign). This
    ONE change fixes every private-preview thumbnail in the app at once: the editor's own upload
    panel, `components/story/preview-gallery.tsx`/`preview-content-body.tsx` (owner/editor preview +
    moderator review), and `app/(contributor)/my-stories/story-cover-thumbnail.tsx` — none of those
    needed their own change.
  - `app/(contributor)/stories/[id]/export/route.ts` (PDF export) — `collectImages` now calls
    `lib/story/image-bytes.ts#getImageBytes(media)` instead of `downloadMediaPreviewBytes` directly;
    a `google_drive` row fetches via `drive-client.ts` using the owner's token (looked up via
    `get_drive_media_for_proxy`, same pattern as the public proxy route), a `supabase` row is
    unchanged.
  - `lib/story/public-queries.ts` (`getPublishedStoryMedia`, `listPublishedStories`) — additive casts
    exposing `storage_backend` / `cover_media_id`+`cover_storage_backend`, which the RPCs already
    return as of the round A review fix; no query shape change.
  - `app/(public)/stories/[id]/page.tsx` — og:image cover, inline content-block images, and the
    trailing `StoryGallery` all resolve through `getImageUrl`/`getCardCoverUrl`. **Only ever published
    media**: the cover and content map both come from `getPublishedStoryMediaDeduped`, which wraps
    `get_published_story_media` — scoped to `published_revision_id` specifically (Rule 10) — so a
    draft/pending Drive (or supabase) photo can never reach an og:image or the page body regardless
    of backend.
  - `app/(moderation)/moderation/stories/[id]/page.tsx` — the published-snapshot inline-image map
    swapped the same way.
  - `components/story/story-card.tsx`, `components/home/featured-story-slide.tsx`,
    `components/home/story-index.tsx`, `components/story/story-family.tsx` — all read `StoryCardData`
    (the shared `list_published_stories()` row shape) and now call `getCardCoverUrl(story)`, which
    falls through to the exact same `getPublicImageUrl(cover_image_path)` call when the two new
    columns are absent — covers every existing fixture/test unmodified.
  - `components/story/story-gallery.tsx` — `GalleryImage` gained an optional `storage_backend`;
    renders via `getImageUrl`.
  - `app/sitemap.ts`, `app/robots.ts`, `components/story/editor/markdown-live-decorations.ts` —
    unchanged: the sitemap carries no image URLs, and the live-decoration thumbnail goes through
    `mintPreviewUrlAction`, already covered by the `media-actions.ts` fix above.
- **`next/image` decision: none of these sites use it.** Grepped every read site this round touches
  (`story-card.tsx`, `featured-story-slide.tsx`, `story-index.tsx`, `story-gallery.tsx`) — all already
  render a plain `<img>` with an explicit `eslint-disable @next/next/no-img-element` comment, on the
  grounds that a signed/short-lived or content-addressed URL isn't an optimizer-cacheable static
  asset. `/media/<id>` for a Drive image is no different (same-origin, sometimes `private, no-store`
  for a preview) — using `next/image` for it would risk Next's image optimizer caching a PRIVATE
  preview response publicly, which plain `<img>` never does. Nothing needed to change; this is simply
  confirmed, not a new decision.
- **Known open question, still not resolved:** the move tool, "download all"/My Photos page, and the
  cleanup sweep for abandoned staging files (slices 4/7/8/9 of the design doc) are untouched —
  out of scope for both rounds so far.

## Drive folder layout

Extends the Drive upload work above: Drive photos are no longer all dumped loose into one
"Kakinotes" folder. Each story gets its own subfolder, named after its title, with its photos
numbered by display order inside it.

- `story_drive_folders` (`supabase/migrations/20261007190006_story_drive_folders.sql`, **not
  applied** — file only) — one row per story with a Drive folder: `story_id` (PK, FK `stories`),
  `owner_user_id`, `drive_folder_id`, `folder_name`. Deny-all RLS, same pattern as
  `contributor_drive_connections`.
- **Shared editor RPCs are NEVER reshaped.** `save_revision_draft`, `reorder_story_media`,
  `set_story_cover_media` and `detach_story_media` are used by other in-flight branches against
  this shared dev database, and by the currently deployed app in production — this migration does
  not touch their signatures or return shapes at all, to avoid a deploy-order window where a
  migration lands before the matching app code and an old client gets a shape it doesn't expect.
  Even `authorize_drive_media_finalize` — created by this feature's own uncommitted slice 3, called
  only by this feature's own code — gets a **new function**, `authorize_drive_media_finalize_v2`
  (returns the reservation's `story_id`; the original is left untouched, unused but in place)
  rather than a DROP+CREATE, for the same reason at a smaller scale.
- **RPCs added by this migration**, each re-checking `_is_self_submitted_story_owner(story_id)`:
  `get_story_drive_folder`, `upsert_story_drive_folder` (insert-or-update, `ON CONFLICT (story_id)`
  makes the write race-safe), `list_my_story_drive_folder_names` (for the uniqueness check),
  `list_story_drive_media_for_sync` (a story's Drive media in display order — current draft
  revision if one exists, else the published revision), `authorize_drive_media_finalize_v2` (above),
  and `get_story_drive_sync_state(story_id)` — the one cheap, owner-checked lookup described below.
- **Naming.** `lib/story/drive-folders.ts#sanitizeStoryFolderName`: trim, collapse whitespace, strip
  `/ \ : * ? " < > |`, cap at 100 chars, empty → "Untitled story". `uniqueFolderName` appends
  " (2)", " (3)", … against the owner's other story folder names. A linked story gets its own
  top-level folder inside "Kakinotes" like any other story — links never nest one story's folder
  under another's (Drive folders predate story links and were never hierarchical either way).
- **`ensureStoryFolder(supabase, accessToken, userId, storyId)`** — finds or creates the story's
  folder; renames it in place (same Drive folder id) when the title-implied name has changed. Not
  best-effort: called directly on the upload path, where a Drive failure must fail the upload.
  Shares its folder-resolution logic (`resolveStoryFolder`) with `renameStoryFolderIfExists` below,
  parameterized by whether a missing folder should be created.
- **`syncStoryFolder(userId, storyId)`** — best-effort (never throws): calls `ensureStoryFolder`,
  then renumbers the story's Drive media to `01.ext`, `02.ext`, … (extension from
  `processed_mime_type`: jpeg → `.jpg`, png → `.png`), moving any loose file into the folder. Two
  passes — temp-rename everything that needs a new name first, then assign the real names — so two
  files never need the same name at the same instant, even though Drive itself tolerates duplicate
  names. Only files that actually need a change make a Drive call.
- **`renameStoryFolderIfExists(userId, storyId)`** — best-effort (never throws): renames the
  story's folder ONLY IF one already exists; never creates one (a title edit on a story with no
  Drive photos yet must never spontaneously create a Drive folder). No-ops with zero Drive calls
  when the title-implied name already matches the stored one.
- **`getDriveSyncGate(storyId)`** — best-effort (never throws, returns `null` on any error):
  the ONE new, cheap post-response lookup (`get_story_drive_sync_state`) every trigger below calls
  inside `after()` to decide whether `syncStoryFolder`/`renameStoryFolderIfExists` are worth
  attempting at all. Returns `{ hasDriveMedia, hasFolder }`.
- **Trigger points — all scheduled via `next/server`'s `after()`, all best-effort:**
  - Upload finalize (`lib/story/drive-sync.ts#finalizeDriveMediaUpload`): `ensureStoryFolder` runs
    first (not best-effort, not deferred — the derivative is written directly into the story
    folder), then `syncStoryFolder` runs after the DB record succeeds.
  - Reorder/cover/detach (`app/(contributor)/stories/[id]/edit/actions.ts`): each action calls its
    underlying `reorder_story_media`/`set_story_cover_media`/`detach_story_media` mutation exactly
    as `main` does and returns its response unchanged. Inside `after()`, it calls `getDriveSyncGate`
    and runs `syncStoryFolder` only when `hasDriveMedia` is true.
  - Title save (`saveRevisionFieldsAction`): calls `save_revision_draft` exactly as `main` does.
    Inside `after()`, it calls `getDriveSyncGate` and runs `renameStoryFolderIfExists` only when
    `hasFolder` is true — which itself only makes a Drive call if the title-implied name has
    actually changed.
  - `storyId` is passed into each of these four actions by the client as an added, trailing,
    optional parameter (the editor component already has it from its own `storyId` prop) — a
    courtesy, never an authorization input: `get_story_drive_sync_state` re-derives
    `_is_self_submitted_story_owner(storyId)` independently, so a wrong/forged value can at most
    ask about a different story the same caller owns.
  - A Supabase-backend story or a non-Drive user still pays one tiny post-response `getDriveSyncGate`
    lookup it never waits for, but triggers zero Drive API calls and no further DB writes.
  - `createClient()` reads `cookies()` to build the session-scoped Supabase client; this is
    supported inside `after()` for Server Functions (Server Actions are Server Functions) per
    `next/dist/docs/01-app/03-api-reference/04-functions/after.md`'s "In Route Handlers and Server
    Functions" section — confirmed, not assumed. These calls run as the signed-in contributor,
    never through the admin/service-role client.
- **Staging folder.** `lib/drive/drive-client.ts`'s raw-upload staging folder moved from a top-level
  "Kakinotes staging" sibling to a nested "Kakinotes/.staging" — `ensureAppFolders` finds-or-creates
  the new location and, best-effort, looks for the old top-level folder by name; if found and empty,
  deletes it permanently; if not empty (an abandoned raw upload), leaves it alone.
- **`story_media.drive_folder_id` stays a write-time snapshot.** Immutable once promoted (the
  existing transition trigger) — never updated for a promoted row even after a move. Updatable for a
  non-promoted row. Nothing about serving depends on it; the proxy route resolves bytes from
  `drive_processed_file_id` only.
- **Backfill.** `scripts/drive-backfill-story-folders.mjs` — dry-run by default, `--apply` to act.
  Runs outside the app's TypeScript/RLS boundary (service-role REST + Drive REST directly, same
  shape as `scripts/reprocess-failed-story-media.mjs`), since the per-story RPCs' own `auth.uid()`
  ownership checks are unreachable from a service-role caller with no user JWT.
- **Not built this round:** the move tool and My Photos page (slices 7/9 of
  `docs/google-drive-integration.md`) are unaffected by this folder layout and remain out of scope.

## Testing strategy

- Vitest + React Testing Library: component/page content assertions and pure logic
  (`resolveContributorAccess`, `resolveStaffAccess`, `resolveSafeReturnTo`, every Zod schema), not
  fragile rendering of async Server Component layouts.
- Server Actions (`app/(auth)/actions.ts`, `app/(contributor)/actions.ts`) are unit-tested with the
  Supabase client and `next/navigation`'s `redirect()` mocked at the import boundary (same "test the
  boundary, not the live call" convention as the Supabase modules note below) — this is what verifies
  ownership scoping (`.eq("id", user.id)` always uses the _session's_ id, never a form field),
  generic auth error messages, and that `redirect()` only ever receives a `resolveSafeReturnTo()`-
  validated target.
- Playwright: `tests/e2e/home.spec.ts` (public nav, staff-route 404s for signed-out visitors) and
  `tests/e2e/auth.spec.ts` (sign-up/in/forgot/reset pages render; a signed-out visit to a protected
  contributor route redirects to `/sign-in?next=<path>`; an invalid `/auth/callback` link redirects
  to a friendly sign-in error instead of crashing). The protected-route redirect test is the first
  Playwright spec to actually exercise `proxy.ts`'s Supabase call. `.env.local` now points at a real
  linked Supabase project (see below), so this call is a genuine round trip, not a DNS failure — it
  was originally confirmed fast/non-flaky against placeholder values too, before the project was
  linked. `tests/e2e/editorial-upload.spec.ts` and `tests/e2e/content-import-body-size.spec.ts` (Prompt 4
  Sub-phase 4) sign in as the real fixed `editor` test account and exercise the real multipart
  upload Route Handler and Server Action body-size margin end-to-end, against the linked hosted
  project. `tests/e2e/cross-contributor-access.spec.ts` (Prompt 4 Sub-phase 5) signs in as two
  independent, fixed test accounts (`owner`/`other`, plus a spot-check using `editor`) in two fully
  separate browser contexts and proves one contributor's session cannot read, preview, or upload to
  another contributor's story through the real pages — this is the UI-level counterpart to
  `tests/integration/story-rls.integration.test.ts`'s API-level cross-account denial tests, and it
  found a real, live-reproducing bug: `app/(contributor)/stories/[id]/edit/page.tsx`,
  `app/(contributor)/stories/[id]/preview/page.tsx`, and `app/(editor)/editorial/[id]/edit/page.tsx`
  all leaked a live HTTP 200 to a per-row-unauthorized visitor (`get_my_story_with_draft()`/
  `get_story_preview()` raise a Postgres exception rather than returning zero rows for an
  unauthorized caller, and neither an uncaught exception nor an explicit `notFound()` call deep in
  these particular Server Component trees set a real HTTP status in this app's current
  Next.js/Turbopack setup — the same failure mode already documented below for `/editorial`'s
  role-level check). Fixed the same way: `proxy.ts` now runs the same authorization RPC itself,
  before any RSC render can commit a 200, and returns a real 404 directly if it's denied — see
  `proxy.ts`'s `canReadStoryDraft`/`canPreviewStory` and their call sites for the current
  implementation.
- `npm run verify` = format:check + lint + typecheck + test + build (non-destructive, no server).
  `npm run verify:full` adds the Playwright run, reusing the build `verify` already produced
  (Playwright's `webServer` is `npm run start` only — never rebuilds) so nothing builds twice.
- **Server-side modules with native, WASM, or self-resolving dependencies MUST have Playwright
  coverage — Vitest cannot substitute, and a green `next build` proves nothing.** Vitest imports
  such a module directly in plain Node and never touches Next's bundler at all; `next build` can
  compile cleanly while the emitted chunk fails the moment a request actually reaches it. This is
  not hypothetical: the PDF importer shipped with 384 passing Vitest tests and a green build
  while both of its Route Handlers threw at runtime under Turbopack, because
  `require.resolve("pdfjs-dist/package.json")` is a bundler-visible call that Turbopack rewrites to
  its own module identifier instead of a filesystem path (full account in
  [docs/implementation-status.md](implementation-status.md), "2026-08-18 — PDF import:
  Turbopack fix"). Playwright is the only layer here that runs the real production build, so it is
  the only layer that can catch this class of bug. `tests/e2e/pdf-import.spec.ts` is the pattern to copy:
  it asserts a real `200` and real rendered bytes from the route, and it was verified to fail when
  the fix is reverted. The packages this applies to today are `pdfjs-dist`, `@napi-rs/canvas`, and
  `sharp` (see `next.config.ts`'s `serverExternalPackages`).
- **RLS is now live-verified, not just reviewed.** Every policy in the Prompt 2 migrations was
  manually reviewed against the anonymous/owner/other-user/editor/moderator/admin matrix, and then
  the schema was pushed to a real linked Supabase project (`ybhydepjaantkngngvuf`) and exercised
  directly against its Auth/PostgREST APIs: signup → trigger-created `profiles`/`user_roles` rows,
  anonymous read denial, self-role-escalation denial (both direct `PATCH` and the `admin_set_user_role`
  RPC), and contributor-identity-hijack denial all behaved exactly as designed. This also surfaced and
  fixed a real bug — see "Known trade-off" below and
  [docs/implementation-status.md](implementation-status.md) "Prompt 2 detail" for the full account.
  What's _not_ yet verified: the real email-link round trip through `/auth/callback` (the project's
  redirect allow-list hasn't been confirmed configured — see implementation-status.md "Manual Supabase
  settings required").

## Media processing and publication pipeline (Prompt 4 Sub-phase 2)

Built after seven rounds of plan review (see the approved plan for the full decision history).
Backend and migrations only — no moderation UI ships in this sub-phase; Prompt 6 owns that UI and
will call `begin_story_publication_attempt()`/`finalize_story_publication()` directly. All 9
migrations are pushed and live-verified against the linked hosted project — see
[docs/implementation-status.md](implementation-status.md) "Prompt 4 detail" for the full account,
including the real bug the RLS integration suite's live run surfaced in
`scripts/rls-test-cleanup.sql` (the new attempt/copy-attempt tables' `on delete restrict` foreign
keys needed a cleanup-order fix). **Live-verified as of Sub-phase 4:** a full round trip through
actual Storage bytes (upload → `sharp` processing → public-bucket copy) is now exercised for real,
end-to-end, by `tests/e2e/editorial-upload.spec.ts` — the gap this section previously deferred to
Sub-phase 5 is closed.

### Storage buckets

Two buckets, created in `20260804090700_story_media_storage_buckets.sql`:

- `story-images-private` — never public. Holds original uploads
  (`{story_id}/{media_id}/original.<ext>`) and processed-derivative staging
  (`{story_id}/{media_id}/processed-{sha256}.<ext>`, content-addressed). Writes are gated by
  `_can_write_reserved_media_path()`, a Storage RLS helper that parses the object path strictly
  (exactly three components, the first two valid UUIDs, no traversal/backslashes/percent-encoding)
  and requires an exact match against a real, still-`pending_upload`, still-editable reservation,
  authorized via the same relationship set `_authorize_revision_edit()` uses — a direct Storage API
  write to an arbitrary or another user's path fails at this policy, not merely because the app
  chooses not to attempt it. Reads are gated by `_can_access_story_media()`.
- `story-images-public` — world-readable by design. Every write (INSERT/UPDATE/DELETE) is
  restricted to `service_role` — no client, including an authorized owner or moderator, ever
  writes to this bucket directly. The only code path that ever does is
  `copyStoryMediaToPublic()` in `lib/story/image-pipeline.ts`, and only as part of an active
  publication attempt.

### The media processing-state machine

`story_media.processing_state`: `pending_upload → uploaded → processing → processed | failed →
promotion_pending → promoted`. Enforced at two independent DB levels — a `BEFORE UPDATE` trigger
(`story_media_validate_processing_state_transition()`) allow-listing exactly the valid `(old, new)`
pairs, and state-dependent `CHECK` constraints ensuring a state can't exist without its required
fields (e.g. `approved_public_storage_path is not null` if and only if `processing_state =
'promoted'`) — regardless of which function attempts a change. `promoted` is immutable: a
same-state `promoted → promoted` update is only a no-op if every recorded value is unchanged;
changing any of them is rejected by the trigger.

Column semantics, made unambiguous (a real ambiguity in the original Prompt 3 `width`/`height`
columns, which always described the _processed_ derivative despite the generic name): renamed to
`processed_width`/`processed_height`, with new `source_width`/`source_height` columns for the
original upload. Both pairs are **server-detected via a real `sharp` decode during processing**,
never client-supplied — `finalize_story_media_upload()` only records the raw observed byte size
(read directly from `storage.objects`, not trusted from the client) at upload time; true MIME type
and dimensions aren't known until `record_processed_story_media()` runs. `source_mime_type` is the
one exception forced by an inherited Prompt 3 `NOT NULL` constraint: `begin_story_media_upload()`
must insert _some_ value at reservation time, so it stores the client-declared MIME as a
non-authoritative placeholder (used only to pick the reserved path's extension) — this value is
never trusted for any validation or safety decision, and is overwritten with the server-detected
true value the moment processing succeeds.

### Upload reservation flow

`begin_story_media_upload()` / `finalize_story_media_upload()` / `cancel_pending_story_media_upload()`
supersede Prompt 3's single-step `attach_story_media()` (dropped). The DB row is created _before_
the storage write, but as an explicit reservation (`pending_upload`), never a claim that bytes
exist — `finalize_` is the step that runs after the storage write succeeds. Authorization for both
is exactly `_authorize_revision_edit()`, reused verbatim (not a separately maintained relationship
list). The 12-image-per-revision limit is enforced transactionally, under a lock on the revision
row, counting already-joined `story_revision_media` rows plus not-yet-finalized `pending_upload`
reservations together. `finalize_story_media_upload()` is safely retryable after a stale-version
error without re-uploading bytes: object-existence/size and re-derived authorization are checked
first (version-independent), and only the final join-creation step is version-gated — a repeat
call after the row has already moved past `pending_upload` is a no-op. No automatic reaper runs
inside these functions; an abandoned reservation is cleaned up only by explicit cancellation or the
maintenance script (below).

**Where the bytes travel: the browser writes to Storage directly, never through this server.**
Until 2026-08-27 the contributor's raw file was POSTed to
`app/(contributor)/stories/[id]/edit/upload/route.ts`, which relayed it on to Storage. That route no
longer exists (`20260827090000_direct_to_storage_uploads.sql` is the change that removed it). The
reason it had to go is a platform ceiling this app cannot configure away: Vercel's Node.js Functions
are invoked synchronously through AWS Lambda, whose request payload is base64-encoded for binary
bodies, working out to an effective **~4.5 MiB** on the raw bytes a Function can receive. Root-caused
live: a 24MP iPhone HEIC (4.1 MB) was rejected with a 413 carrying a **non-JSON** body — proof the
platform refused the request before this app's own code, which always answers JSON, ever ran — while
a 12MP HEIC from the same phone succeeded every time. No in-code limit could have fixed that,
because our code was never reached.

The authorization model did **not** change. Storage RLS was already scoped to the caller's own
`auth.uid()` via `_can_write_reserved_media_path()`, never to "the request came from our server", so
moving the bytes off this server removes a hop without removing a check. That policy still parses the
object name strictly (exactly three segments, two real UUIDs, an `original.(jpg|png|webp|heic)`
filename), requires a matching row that is still `pending_upload` at the reserved path, and re-derives
edit rights on the owning story.

**The current sequence.** Three bytes-free Server Actions in
`app/(contributor)/stories/[id]/edit/upload-actions.ts` — UUIDs and short strings only, no file ever
crosses them — driven by `components/story/image-upload-manager.tsx`:

1. `beginMediaUploadAction(revisionId, sourceMimeType)` → `begin_story_media_upload()`. Reserves the
   row and returns `{ mediaId, reservedPath }`.
2. The browser reads its own Supabase session and `POST`s the file straight to
   `/storage/v1/object/story-images-private/<reservedPath>` with `x-upsert: false`, using its own
   access token.
3. **HEIC only:** `transcodeHeicUploadAction(mediaId)` → `authorize_heic_transcode()` verifies the
   staged object exists and is within the HEIC ceiling, the server downloads it (an _outbound_
   request, never subject to the inbound body limit), transcodes via the unchanged
   `lib/story/heic.ts`, and `record_heic_transcoded_original()` rewrites the reservation onto the
   resulting `original.jpg`. A raw `.heic` is therefore only ever a transient staging object in the
   private bucket, and is gone before anything downstream can see a fourth format.
4. `finalizeMediaUploadAction(mediaId, expectedVersion)` → `finalize_story_media_upload()`, which
   reads the object's **true** stored size from `storage.objects` (never a client claim), enforces
   15 MiB, creates the revision-media join, and bumps the authoring version exactly once.
5. Still inside that same action, `processStoryMedia(mediaId)` runs synchronously (see "Processing"
   below).

**Three size ceilings, deliberately nested.** The private bucket's own `file_size_limit` is 30 MiB —
a coarse outer bound that exists only so a large HEIC's staging write is not capped below the ceiling
`authorize_heic_transcode()` enforces. It is not a loosening: the final `original.*` is still held to
15 MiB by `finalize_story_media_upload()`, and the processed derivative to `MAX_PROCESSED_BYTES`
(8 MiB) by `record_processed_story_media()`. Those two remain the precise inner bounds.

**Failure handling.** If `finalize_` throws, the action calls `cancelPendingStoryMediaUpload()` so a
failed attempt does not leave a live `pending_upload` reservation. Bytes already written to the
private bucket are _not_ deleted inline — `scripts/cleanup-abandoned-media-uploads.mjs` (below) is
the sweeper for those, and is now the primary cleanup path for orphaned objects rather than the
backstop it used to be, since the server no longer holds the bytes it would need to clean up. A
processing failure after a successful finalize is not an upload failure: `processStoryMedia()`
records its own specific error state and the action still returns success, because the image _is_
attached — just not yet usable. The client polls `processingState` to find out.

**What this fixed, and what it did not.** The 8.3s original-upload leg is gone from the serverless
function entirely, and with it the `export const maxDuration = 60` that used to exist purely to stop
the platform killing that leg mid-request — there is no `maxDuration` anywhere in the codebase now.
But **processing is still synchronous inside a serverless function**: download the original, decode,
resize/re-encode, upload the derivative, download it again to verify its bytes, record. Worse, the
`processStoryMedia(mediaId, knownOriginalBytes?)` fast path is no longer used — the old route passed
the bytes it had just uploaded, and the Server Action has no bytes to pass, so the download in step
one is back. That was measured at ~2-3s on a real 5.4 MB photo.

> **Open risk, not a solved problem.** Nobody has re-measured the processing half on its own since
> the upload leg moved off the function, and `maxDuration` is no longer set to protect it. If image
> processing starts failing in production while working locally, this is the first place to look —
> the honest fix remains a background job or queue, which is still outside this phase's scope.

### HEIC normalization (`lib/story/heic.ts`)

iPhones shoot HEIC by default, and a HEIC file transferred to a computer (rather than picked
straight out of the iOS photo picker, which often auto-converts) arrives as HEIC. Sharp's prebuilt
libvips can _parse_ a HEIC container but cannot decode one — its bundled libheif ships no HEVC
decompressor ("Support for this compression format has not been built in"), because that decoder is
patent-encumbered. AVIF (AV1 in the same container) decodes fine; an iPhone photo does not. So the
route handler decodes HEIC with `heic-decode` (a WASM libheif build, imported lazily so non-HEIC
uploads never pay for its ~6 MB payload) and re-encodes the raw pixels to **JPEG** via sharp,
**before** a path is reserved or any row is written.

Normalizing at the boundary is deliberate: HEIC never becomes a fourth format anywhere downstream.
The buckets' `allowed_mime_types`, the `begin_story_media_upload()` /
`record_processed_story_media()` MIME whitelists, `story_media.source_mime_type`, and the
pipeline's own sniff all still see exactly `image/jpeg | image/png | image/webp`, so no migration,
RLS change, or storage-policy change was needed. The trade-off: the stored "original" for a HEIC
upload is that JPEG transcode, not the HEIC bytes — acceptable because the original is private
staging material only, and the published derivative is always a re-encode of it.

**PNG was tried first and reverted** — a real-photo test proved it non-viable. A lossless PNG
re-encode of an ordinary 4284x5712 iPhone photo came to 51 MB against a 5 MB JPEG re-encode of the
exact same pixels, and both `MAX_UPLOAD_BYTES` and the storage buckets' own `file_size_limit`
(`supabase/migrations/20260804090700_story_media_storage_buckets.sql`) are fixed at 15 MiB — so PNG
would reject perfectly ordinary uploads at both the app layer and, even if that check were relaxed,
the storage layer too (a schema change, not a config tweak). PNG's losslessness buys nothing back
here regardless: the HEIC source is already lossy HEVC, so a lossless re-encode of it just spends
far more bytes on the same already-lossy pixels.

**Does not** pre-check dimensions via a separate `sharp(bytes).metadata()` parse ahead of decoding —
that was the first implementation, and it was a real bug: sharp's bundled libheif enforces its own
hard ceiling of 16 references in a HEIC container's `iref` box, and an ordinary modern iPhone photo
routinely exceeds it (Portrait mode / Deep Fusion / Live Photo all link extra image items —
thumbnail, depth map, portrait matte — via `iref`), throwing `Security limit exceeded: Number of
references in iref box (N) exceeds the security limits of 16` on files `heic-decode` (the separate
WASM libheif build actually used for the real decode) opens without issue. Reproduced directly
against a real 3.5 MB iPhone photo before the fix. `MAX_INPUT_PIXELS` (the decompression-bomb guard)
is now enforced from the dimensions `heic-decode` itself returns, checked immediately after decode
and before the (comparatively expensive) JPEG re-encode — not before the HEIC decode. That is an
accepted narrowing of the guard, not an oversight: this endpoint requires an authenticated
contributor with edit rights on the revision (never anonymous), and the compressed input is already
bounded by `MAX_UPLOAD_BYTES` before it reaches here. libheif applies the container's `irot`/`imir`
transforms while decoding, so the JPEG is upright and carries no metadata at all.

Sniffing lives in `lib/story/image-validation.ts`, split in two on purpose:
`sniffImageMimeType()` (the three _stored_ formats — used by the storage-facing pipeline, and still
rejects HEIC) and `sniffUploadMimeType()` (those three plus HEIC — used only at the upload
boundary). HEIC detection is an ISO-BMFF `ftyp` brand check; `avif`/`avis` and the video brands are
deliberately excluded.

### Processing (`lib/story/image-pipeline.ts` — the one module allowed to import `lib/supabase/admin.ts`)

Enforced by two independent layers: `import "server-only"` (build-time — webpack errors if a
client bundle transitively imports it) and an ESLint `no-restricted-imports` rule
(`eslint.config.mjs`) banning `@/lib/supabase/admin` everywhere except this one file.

`processStoryMedia(mediaId)`: downloads the original, sniffs magic bytes (JPEG/PNG/WebP only, no
extra dependency — three fixed signatures), decodes with `sharp({ limitInputPixels: 50_000_000 })`
(decompression-bomb guard), rejects animated sources (checked via `metadata.pages` — **requires
decoding with `{ pages: -1 }`**, otherwise `pages` is always `undefined` even for a genuinely
animated source; found via a unit test that tried to build an animated fixture), auto-orients via
`.rotate()` then re-encodes (sharp strips all metadata by default unless `withMetadata()` is
called, which it never is — verified directly in `lib/story/image-pipeline.test.ts` against a
source with real embedded EXIF), resizes to a 2000px long-edge cap, computes the sha256 of the
_processed_ bytes, and stages the result at a content-addressed private path. Verifies the actually
stored object's bytes/hash before treating the operation as complete — an upload call returning
success is never trusted blindly. Records the result via `record_processed_story_media()`
(`service_role`-only), or a specific failure via `record_story_media_processing_failed()`.

`copyStoryMediaToPublic(mediaId, approvalAttemptId)`: called only as part of an active publication
attempt. Calls `begin_story_media_copy_attempt()` (flips `processed → promotion_pending` and
records a durable, retained-forever `story_media_public_copy_attempts` row _before_ any public
write is attempted), copies the already-processed bytes to the public bucket's content-addressed
path, verifies the copy, and records `verified` or `failed`. Idempotent: a content-addressed path
can never have two different byte sequences recorded as "correct" under it, so a retry either finds
the existing object already correct or overwrites it with a freshly-verified copy.

`mintMediaPreviewSignedUrl(mediaId)`: looks up the private staging path via
`get_media_private_path_for_preview()` (`service_role`-only, no caller-identity check of its own —
safe only because the calling Server Action already ran `authorize_story_media_preview()` on its
own regular client first) and mints a 120-second signed URL. **A signed URL does contain the object
path as part of its structure** — that's normal; the actual guarantee is that no raw path is ever
returned as an independent, client-inspectable value, and the browser only ever receives the final
bearer URL, minted only after server-side authorization. Once minted, the URL works for anyone
holding it until expiry — the security boundary is entirely who is allowed to _mint_ one, not who
uses it afterward.

### Publication attempts

`story_publication_attempts`: a trusted parent, `id` minted server-side by
`begin_story_publication_attempt(revision_id)` (moderator/admin only) — no function anywhere
accepts a client-generated attempt id as the _origin_ of a new attempt, though the minted id is
legitimately passed back and used as a reference by every later call, each of which independently
re-verifies it (exists, `active`, matches revision/media, caller is `initiated_by` or an admin).
Only one attempt may be `active` per revision at a time, enforced by a partial unique index, not
merely an application check.

**Retrying a failed approval resumes the attempt**
(`20261125100000_resume_active_publication_attempt.sql`). Every approval starts with
`begin_story_publication_attempt()`, so for a revision that already has an active attempt it returns
that attempt's id to the moderator who started it or to an admin, and refuses any other moderator
(the same ownership rule the later calls apply). `initiated_by` does not change; the
`moderation_actions` row records whoever finalized. The exception is an attempt with resolved copy
rows: the cleanup script resolves stale copies but leaves the attempt `active`, and a resolution is
immutable, so `finalize` could never succeed. `begin` abandons that attempt the way
`moderate_revision()` does and mints a new one. The copy step runs as `service_role`, where
`auth.uid()` is null, so `begin_story_media_copy_attempt()`'s ownership check evaluates to null and
never refuses; the caller is authorized at `begin` and again at `finalize`, both on the moderator's
own client.

**An attempt ends when its revision leaves review**
(`20261125110000_abandon_attempt_when_review_ends.sql`). A trigger on `story_revisions` abandons the
active attempt whenever a revision stops being `submitted` for any reason but approval (withdraw,
reopen for editing, archive, consent withdrawal, takedown, or a route added later): its copy rows
become `abandoned` and its `promotion_pending` photos go back to `processed`, so the next revision
can publish them. Each route keeps its own authorization, and `moderate_revision()` still abandons
first with its ownership check. The migration also repairs attempts stranded before it.

**Photos copied for an approval that did not happen are deletable**
(`20261125120000_remove_abandoned_public_copies.sql`). The copy step writes to the public bucket
before `finalize`, so an abandoned attempt can leave an unapproved photo there (Rules 13-14). The
cleanup script lists copies abandoned over an hour ago, claims each under the photo's row lock
(`maintenance_claim_abandoned_public_copy()`), deletes only the path the claim returns, then records
it. A path that is published, was ever promoted, or has an unresolved copy by a newer attempt is
never claimable; while a claim is open (10 minutes) `begin_story_media_copy_attempt()` refuses that
photo. Nothing schedules the script: until someone runs it, such a photo stays reachable by its
content-hash URL.

`story_media_public_copy_attempts` is append-and-update,
**never-delete** — a row is retained and marked `resolved_at`/`resolution` (`promoted` / `abandoned`
/ `superseded`), giving a permanent, queryable audit trail of every publication attempt.

`finalize_story_publication(revision_id, approval_attempt_id, ...)` is the single atomic
publication transaction, called through the moderator's own regular client (the copy work above
already ran via the admin client separately). **No `expectedVersion` parameter** — submitted
revisions are already immutable (`story_revisions_protect_immutable_content()`), so the attempt's
own active/finalized/abandoned state plus row locks are the concurrency boundary, not the authoring
version. For every attached media item, it accepts either already-`promoted` (reused unchanged from
a prior publication — `create_next_draft_revision()` can clone media that's already public; never
recopied, never re-transitioned) or `promotion_pending` with a `verified` copy for _this exact_
attempt (only this category transitions to `promoted`, with `approved_public_storage_path` taken
from the copy-attempt record, never a fresh parameter). Idempotent: retrying an already-`finalized`
attempt is a safe no-op. `moderate_revision()` is narrowed to `reject`/`changes_requested` only —
`'approve'` now raises, directing callers to the attempt-based flow, which is what makes it the only
path to approval rather than an optional one. Both `finalize_story_publication()` and
`moderate_revision()`'s reject/changes-requested path lock the attempt row and re-check `active`
status, so a race between "finalize this attempt" and "reject this revision instead" resolves to
exactly one winner (the loser gets a clear "already resolved" error); a reject after a partial
approval attempt reverses `promotion_pending` media back to `processed` and marks the copy-attempt
rows `resolved`/`abandoned` — never touching an already-`promoted` (fully terminal) row.

### Submission requires processed media, not merely uploaded

`submit_revision_with_consent()` (migration `20260804090500`) now raises unless every attached
`story_revision_media` row's underlying `story_media.processing_state` is `processed` or later —
object existence alone (`uploaded`) is not enough. This closes the gap where a contributor or
reviewing contributor could submit/approve content whose images hadn't actually finished
processing. A zero-image revision is unaffected (the check is vacuously satisfied).

### Private preview — a dedicated RPC, never a reused staff function

`get_story_preview(story_id)` authorizes owner, linked contributor, assigned editor, or admin, and
**returns no storage path of any kind** — only `media_id` and presentation fields — since anything
a regular-client-reachable `SECURITY DEFINER` function returns is visible to the browser over
PostgREST. It structurally excludes `story_revision_editor_notes`/`moderation_action_notes` (no
column, no join to either exists in the function body) rather than relying on a UI component to
simply not render fields it was handed. `authorize_story_media_preview(media_id)` is a separate,
path-free "yes/no" check backing the signed-URL mint flow above.

`_can_access_story_media()` (used by both the above and the private bucket's read policy) scopes a
moderator's access to media attached to a revision that is either currently `submitted` or one
they've already acted on via `moderation_actions` — never a blanket grant merely from holding the
role, which would otherwise leak an unrelated draft's images to a moderator reviewing a different
revision of the same story.

### Maintenance — fail-closed, dry-run by default

`scripts/cleanup-abandoned-media-uploads.mjs` (`npm run media:cleanup:pending`), mirroring
`scripts/run-rls-cleanup.mjs`'s isolation pattern: dedicated `SUPABASE_MAINTENANCE_*` env vars
loaded only via `--env-file=.env.maintenance.local` (never falls back to `.env.local`), a
project-ref-bound confirm string, dry-run by default (`--execute` required for anything
destructive), a hard-coded 100-row batch bound. SQL only ever `SELECT`s candidates
(`pending_upload` reservations older than 24h; unresolved copy-attempts untouched for 1h, which it only
marks abandoned; public copies abandoned over 1h ago, see "Publication attempts") — actual
Storage object deletion always goes through the Storage API, and every database mutation goes
through a narrow, `service_role`-only RPC (`maintenance_cancel_abandoned_reservation()` /
`maintenance_resolve_orphaned_copy_attempt()` / the claim and record pair)
rather than raw SQL, so maintenance mutations respect the same transition trigger/state constraints
as every other path.

### Raw-original retention (2026-10-03)

The raw upload at `story_media.private_storage_path` (full EXIF, GPS included) is deleted once it
is no longer needed, and `story_media.original_deleted_at` records when
(`supabase/migrations/20261003120000_story_media_original_retention.sql`). The rule lives in one SQL
helper, `_story_media_original_is_due()`:

| `processing_state`                           | Raw original                                                                                      |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `processed`, `promotion_pending`, `promoted` | Due immediately — the transition trigger never lets these go back to a state that reads it        |
| `failed`                                     | Due 30 days after upload — kept so `scripts/reprocess-failed-story-media.mjs` can still repair it |
| `pending_upload`, `uploaded`, `processing`   | Never touched (still in flight; `pending_upload` belongs to `media:cleanup:pending`)              |

- **Inline:** `processStoryMedia` deletes the raw right after `record_processed_story_media`
  succeeds, then calls `mark_story_media_original_deleted()`. Best-effort: a failure here never
  fails the upload; the row just stays due.
- **Sweep + backlog:** `scripts/purge-media-originals.mjs` (`npm run media:cleanup:originals`), the
  same fail-closed, dry-run-by-default pattern as above. Candidates come from
  `list_story_media_originals_due_for_deletion()`; objects are deleted through the Storage API.
  Loops batches in `--execute` mode and stops if a batch makes no progress. Safe to schedule.
- **Order is always delete, then mark.** A row is never marked while its object might still exist;
  removing an already-missing object is a no-op, so a crashed run converges on the next one.
- **Reprocessing after deletion** fails clearly: `processStoryMedia` records
  `error_code = 'original_deleted'` ("please upload the photo again") without trying a download.
  There is no fallback to the derivative — a `failed` row never has one, and a processed row can
  never be reprocessed anyway.
- Nothing else reads the raw: preview, the photo viewer, PDF export and publication all read
  `processed_private_storage_path`. No storage policy changed.

### A known pre-existing `npm audit` advisory, reconfirmed unaffected

Adding `sharp` as a direct dependency surfaces `GHSA-f88m-g3jw-g9cj` (libvips CVEs, `<0.35.0`) in
`npm audit` — but the flagged node is `next/node_modules/sharp` (the old copy Next.js bundles
internally), not this project's own directly-installed `sharp@^0.35.3`, which is already the fixed
version. Same pre-existing, already-documented `next`-transitive risk as the `postcss` advisory,
not a new one introduced here.

## Self-service authoring UI (Prompt 4 Sub-phase 3)

Built entirely on top of the Sub-phase 2 backend above — no new migrations were needed for the
authoring form/upload/preview flow itself (one narrow exception, noted below).

- **Rich text**: `lib/story/rich-text-serialize.ts` (pure) converts Tiptap/ProseMirror JSON to and
  from the canonical block/run/mark schema. `components/story/rich-text-editor.tsx` wraps
  `@tiptap/react` + `@tiptap/starter-kit` (added as dependencies — React 19 support confirmed via
  `npm view @tiptap/react peerDependencies` before installing), configured to disable every
  node/mark the schema doesn't support (underline, strike, code, code block, horizontal rule, hard
  break), cap headings to H2/H3, and validate link hrefs through `isSafeHref()` at the editor
  level, not only at the Zod boundary. Its closed-loop test drives a real headless `Editor`
  instance through every allowed command and proves the disallowed ones don't exist on the
  configuration at all.
- **Rendering**: `components/story/content-block-renderer.tsx` renders the same schema as real
  JSX — no `dangerouslySetInnerHTML` anywhere in this stack (Rule 7) — used today by the preview
  page, reusable unchanged by the future public story page.
- **Mutation queue**: `lib/story/mutation-queue.ts` is the client-side answer to "many small
  autosave-style mutations, each carrying an `expectedVersion`, must never race each other in
  flight." Per-slot coalescing collapses rapid edits (e.g. every keystroke) into one call; strict
  global serial execution means a later mutation always observes the version the previous one
  produced; a stale-version conflict is reported via callback and never silently discards
  in-memory form state.
- **Edit page**: `app/(contributor)/stories/[id]/edit/page.tsx` + `actions.ts` — nine Server
  Actions (fields/locations/work types/tags/media caption/reorder/cover/detach/cancel-pending-
  upload), each Zod-validating input and returning `{ok:true} | {ok:false, error}` instead of
  throwing (so the mutation queue's conflict detection, which pattern-matches the RPCs' own
  `"Stale version for ..."` error text, works uniformly). `components/story/story-edit-form.tsx`
  (client) owns one `MutationQueue` and one shared `version` ref for the whole form, including the
  image manager.
- **Images**: `components/story/image-upload-manager.tsx` does fast client-side pre-checks
  (type/size — UX feedback only) before POSTing to the upload Route Handler (see "Upload
  reservation flow" above), then reorder/cover-select/detach (detach-and-retain only, never
  delete) and alt-text-required-unless-decorative, enforced both client- and server-side.
- **Preview**: `app/(contributor)/stories/[id]/preview/page.tsx` calls `get_story_preview()`
  exclusively, `export const dynamic = "force-dynamic"` plus `robots: {index:false,follow:false}`;
  `proxy.ts` sets `Cache-Control: no-store` for this path specifically, since a Server Component
  page can influence caching but can't append an arbitrary response header itself.
  `components/story/preview-gallery.tsx` and the image manager's thumbnails both go through the
  shared `app/(contributor)/stories/[id]/media-actions.ts#mintPreviewUrlAction` — authorize via
  `authorize_story_media_preview()` on the caller's own regular client first, then mint via
  `mintMediaPreviewSignedUrl()`; the raw storage path is never sent to the browser. Signed URLs
  expire after 120 seconds; a thumbnail minted early in a long editing session can go stale before
  the page is closed — accepted as a known limitation for this sub-phase rather than building
  proactive refresh logic.
- **Routing**: `proxy.ts`'s protected-path matcher gained a regex
  (`/^\/stories\/[^/]+\/(edit|preview)(\/.*)?$/`) alongside the pre-existing static-string list,
  since a dynamic `:id` segment can't be expressed as a literal path.
- **The one narrow migration this sub-phase actually needed**:
  `story_revision_locations`/`story_revision_work_types`/`story_revision_tags` (Prompt 3) have RLS
  enabled with no policies — every access is a `SECURITY DEFINER` function — but only the writer
  RPCs existed; there was no reader for the edit form to load a draft's prior selections on page
  load. `supabase/migrations/20260804091000_get_revision_selections.sql` adds
  `get_revision_selections()`, symmetric with the writers, same edit-rights authorization.
  **Applied** to the linked hosted project (with explicit go-ahead) and confirmed in sync — see
  [docs/implementation-status.md](implementation-status.md) for why this migration was needed (a
  gap found during this sub-phase, not anticipated when it was scoped).

## Editorial import + consent/approval UI (Prompt 4 Sub-phase 4)

Complete — all 8 migrations (the 5 originally planned, plus 3 corrective migrations written after a
live `test:rls` run against the newly-pushed schema found two real bugs) are pushed and
live-verified against the hosted project (`test:rls` 33/33, both new Playwright specs passing). See
[docs/implementation-status.md](implementation-status.md) "Prompt 4 Sub-phase 4 detail" for the full
account, including every bug found (both before and after the push) and the corrective migrations
that fixed them.

- **Source-kind-partitioned authorization, made explicit and structural.** A story's real owner for
  access-control purposes was, before this sub-phase, resolved by `_is_story_owner()`/several other
  functions checking `stories.owner_user_id OR the story's contributor's linked_user_id` together —
  correct-looking, but wrong once contributors can be relinked (this sub-phase's own new RPCs, below,
  make that a normal operation): `owner_user_id` is only ever meaningful for
  `source_kind = 'self_submitted'` (fixed at creation, never re-derived from contributor linkage);
  the contributor's _live_ `linked_user_id` is only ever meaningful for `source_kind =
'editorial_import'` (where `owner_user_id` is a stale creation-time snapshot, frequently null).
  Every place that resolves "is this caller allowed to act as the story's owner" now branches on
  `source_kind` first and checks only the ONE relevant field — never an OR across both regardless of
  source kind. Fixed in `_is_story_owner()`, `list_my_stories()`, `get_story_preview()`,
  `_can_write_reserved_media_path()` (migration `20260804092200`), and
  `submit_revision_with_consent()`'s own inlined `confirmation_method = 'account'` check (migration
  `20260804092100`, found independently during this sub-phase, not named in the approved plan's own
  list of 4). `assigned_editor_id`/admin checks are a different, always-valid relationship in both
  source kinds and are unaffected by this partition.
- **Restricted, audited contributor linking.** `contributors.linked_user_id` could previously be
  changed by any staff caller via a bare `UPDATE` (the existing
  `contributors_protect_privileged_fields()` trigger only ever blocked _non-staff_ assignment,
  never staff, and never audited the change at all outside `link_contributor_to_user()`'s own
  narrow path). `20260804092400_restrict_contributor_linking_to_named_rpcs.sql` closes this: a new
  private `_set_contributor_linked_user()` helper sets a transaction-local GUC
  (`app.contributor_link_operation`, `is_local = true` — scoped to exactly the one `UPDATE`
  statement's transaction, never manually cleared) that the trigger now requires to match the
  transition direction for _every_ caller including staff, with the single narrow exemption for the
  literal `ON DELETE SET NULL` FK cascade (detected precisely: `new.linked_user_id is null AND
auth.uid() is null` together — the only trigger-firing context in this schema with no active
  session at all). New `unlink_contributor_from_user()` (editor/admin only) is the audited
  counterpart to the existing `link_contributor_to_user()`; `contributor_links` gains an
  `event_type` column (`'linked'`/`'unlinked'`) so its history reads as a coherent timeline.
  Unlinking concerns the contributor _identity_ only — it never touches any story, and the
  source-kind partitioning above already guarantees a self-service story's access can never be
  affected by relinking the contributor record it happens to reference.
- **Consent/terms-version hardening.** `submit_revision_with_consent()` gained a required (not
  defaulted) `p_expected_terms_version` parameter — a mismatch against `current_terms_version()`
  raises with a stable `WHV01` SQLSTATE (`lib/story/rpc-errors.ts#isTermsChangedError()`), the same
  structured-error pattern this codebase already used for `23505`. New
  `get_consent_terms_version(revision_id)` reader is revision-scoped (consent is bound to one
  immutable revision, never a story-wide "latest"). Both function signature changes
  (`submit_revision_with_consent`, `save_revision_draft` — the latter now returns the new
  `story.version` instead of `void`) required a genuine `DROP FUNCTION` + `CREATE FUNCTION` (return
  type and required-parameter changes are not expressible via `CREATE OR REPLACE`), verified safe
  beforehand via `pg_depend` (zero dependents on the old signatures) against the live project.
- **The awaiting-approval submission dead-end**, closed with a narrow carve-out inside
  `submit_revision_with_consent()` itself (not by widening `_revision_is_editable()`, which must
  keep rejecting every other field-editing RPC while a draft awaits contributor review — see
  implementation-status.md for the full reasoning): a linked contributor can now actually submit
  (i.e. "approve") the exact current draft revision of a story that is
  `awaiting_contributor_approval`.
- **Editorial staff UI** (`app/(editor)/editorial/`) — dashboard, new-import form, a contributors
  list deriving `is_linked` at the TypeScript boundary (`lib/story/editorial-queries.ts`, selecting
  `linked_user_id` server-side but never including it in anything returned to a Client Component —
  the application-code equivalent of the story domain's curated-return-shape convention, applied to
  a table that, unlike the story domain, does have ordinary RLS grants), and the editorial edit page
  — reusing `components/story/story-edit-form.tsx`/`rich-text-editor.tsx`/`image-upload-manager.tsx`
  and the existing upload Route Handler **completely unchanged** for the underlying authoring
  mechanics (all three already worked for an assigned editor via `_authorize_revision_edit()`).
  `story-edit-form.tsx` gained one new optional prop (`showContentImport`) purely additive — every
  self-service call site that omits it is unaffected.
- **Content import** (`lib/story/content-import.ts`, new `node-html-parser` dependency) —
  `plainTextToBlocks()`/`sanitizeHtmlToBlocks()` convert arbitrary pasted text/HTML into the
  canonical block schema with full rejection (never truncation) on byte-length/node-count/nesting-depth
  ceilings, dangerous-subtree removal, safe-container unwrapping, nested list/blockquote flattening,
  table/pre/code-to-plain-text conversion, deterministic `<br>` handling, and the existing
  `isSafeHref()` reused for the link-safety matrix. "Use this content" integrates with the mutation
  queue as a destructive replace on the same `"fields"` slot, gated by a synchronous ref
  (`applyingImportRef`) that excludes autosave races, only updating visible state after a
  successful save. A real gap found while wiring this up: `rich-text-editor.tsx` is deliberately
  _uncontrolled_ (see its own code comment), so a successful import additionally needs an
  imperative `RichTextEditorHandle.replaceContent()` (new, additive, `forwardRef` +
  `useImperativeHandle`) to resync the visible ProseMirror document — without it, the next
  keystroke's `onChange` would have derived its snapshot from the stale pre-import document and
  silently reverted the import.
- **Contributor-side review/consent UI** — `app/(contributor)/stories/[id]/preview/page.tsx` gained
  `components/story/submit-consent-panel.tsx` (consent-at-submission, shown whenever the current
  revision is genuinely submittable) and `components/story/contributor-review-panel.tsx`
  (approve/request-changes/decline, shown only while `awaiting_contributor_approval` and the viewer
  is the linked contributor). `app/(contributor)/my-stories/page.tsx` now shows a "Review" CTA
  instead of a dead "Edit" link in that state (`current_draft_revision_id` stays set while awaiting
  approval, but the revision itself is frozen).
- **Server Action body-size margin** — `next.config.ts`'s
  `experimental.serverActions.bodySizeLimit` is `"2.5mb"`, a deliberate +25% margin over
  `lib/story/content-import.ts`'s `MAX_IMPORT_INPUT_BYTES` (2,000,000 bytes, the authoritative
  product-level limit enforced inside the action itself) — confirmed against the installed Next
  16.2.12's own shipped type declarations that this config key is still nested under `experimental`
  in this version, not promoted to top-level.
- **Testing** — `tests/integration/fixtures/tiny.png` (new, committed — a genuinely tiny valid PNG
  generated once via `sharp`) backs a new `tests/e2e/editorial-upload.spec.ts` exercising the real
  multipart upload Route Handler as a signed-in editor, and `tests/e2e/content-import-body-size.spec.ts`
  proves the three-tier body-size behavior above. Both skip themselves (not a hard failure) when
  `.env.test.local`'s editor credentials aren't present; both depend on
  `get_my_story_with_draft()` authorizing the assigned editor
  (`20260804092000`/`20260804092500` — see implementation-status.md), now pushed, and both **pass
  for real (4/4)** against the live project. `content-import-body-size.spec.ts`'s
  `BELOW_PRODUCT_LIMIT` fixture needed a fix while running these for real: its original text
  produced 1000 blocks, over `storyContentSchema`'s separate 200-block cap (a real, correctly-firing
  limit, not a bug) — reduced to stay under that cap so the test reaches the success path it's
  actually named for. New `scripts/cleanup-editorial-e2e-fixtures.mjs` mirrors
  `cleanup-abandoned-media-uploads.mjs`'s fail-closed pattern, deletes Storage objects through the
  real Storage API and verifies each is actually gone via a follow-up `list()` before deleting any
  database row — written, and (per a separate explicit go-ahead requirement) not yet executed, so
  the fixture data these Playwright runs created is still on the hosted project.

## Public discovery and SEO (Prompt 5)

Public reading/browsing (`/`, `/stories`, `/stories/[id]` — the folder is named `[id]` to match
`(contributor)/stories/[id]/`, a Next.js requirement that every route sharing a URL position across
route groups use the same dynamic-segment name; the value is still a slug, not a UUID —
`/contributors`, `/contributors/[slug]`), search/filter/sort, SEO metadata/sitemap/robots, and
reader reporting. Builds only on top of the story domain's existing public-read model
(`get_published_story`/`list_published_stories`/`get_published_story_media`, the only three
functions ever granted to `anon`) — no new table gains a direct grant.

### Public RPCs — extended, not replaced

`list_published_stories()` (migration `20260805100100`, corrected by `20260805100400`, see "A real
bug class" below) now returns everything a story card needs in one call — `cover_image_path`
(lateral join to `story_revision_media`/`story_media`, preferring the explicit cover, falling back
to the first image by `sort_order`), `regions`/`work_types`/`tags` (same curated JSON shape
`get_published_story` already used), and gained `p_cost_band`, `p_has_reported_expense`,
`p_exclude_story_id` (related-stories module), and `p_search` filters — never a per-card follow-up
query. Cost bands (`under_5k` / `5k_15k` / `15k_30k` / `30k_plus`, boundaries at exactly
`500000`/`1500000`/`3000000` cents) were a deliberate Prompt 5 product decision, not invented while
writing Prompt 3's migrations (see "Cost-band bucket thresholds" in implementation-status.md's
former Risks list — now resolved).

Three new anon-granted functions, same template as every existing public-read function (`set
search_path = ''`, explicit `returns table`, re-verify every invariant inside the body, `revoke`
then `grant execute ... to anon, authenticated`):

- `list_distinct_public_travel_styles()` — `travel_style` has no lookup table (free text), so
  filter options must come from what's actually in use among public stories, never a hardcoded list.
  Scans the same public+approved+consent-valid invariant `list_published_stories` checks; dedupes
  case-insensitively/trimmed via `distinct on (lower(trim(...)))`. **Unused since 2026-11-19:**
  travel style was removed from the product. The app no longer calls this function, sends
  `p_travel_style`, or reads `story_revisions.travel_style`. The column, the parameters and this
  function stay in the database until a separate, approved migration drops them.
- `list_public_contributors(cursor, limit)` / `get_public_contributor(slug)` — the contributor
  directory/detail. Deliberately narrower than "`public_status = 'public'`" alone: requires a usable
  `public_slug`, excludes `attribution_type = 'anonymous'` (a contributor who chose to be anonymous
  shouldn't also get a named public profile page), and excludes contributors with zero published
  stories (computed via a lateral join against the same public+approved+consent-valid invariant,
  never a plain count against `stories`, which has no anon grant either way).

### `contributors` table grants — a real gap found and closed

`contributors` uses ordinary RLS (not the story domain's zero-grant model, see the Prompt 2 RLS
strategy section above) — Supabase's default per-table grants meant `anon` had direct
SELECT/INSERT/UPDATE/REFERENCES on every column, including `linked_user_id` and `created_by`, which
must never be public (Engineering Rule 16). RLS was still filtering _rows_ correctly
(`public_status = 'public'` only), but a direct anon `select('*')` on a public row would have leaked
both UUID columns — the exact same class of gap Prompt 3 found and fixed for the story domain in
`20260803090900_lock_down_story_domain_grants.sql`. Fixed in `20260805100000`: `revoke all on
public.contributors from anon`. `authenticated` grants are untouched — every existing
`.from("contributors")` call site in the app (self-service identity, editorial contributor list) is
authenticated-only, grepped and confirmed before making the change. All public contributor reads now
go through the two curated functions above instead.

### Cookie-free public client — what actually makes ISR effective

`lib/supabase/server.ts` calls `next/headers`' `cookies()`, which unconditionally opts a route out
of static rendering/ISR in the App Router regardless of `export const revalidate` — true even for a
page that never actually uses the session. `lib/supabase/public.ts#createPublicClient()` is a
plain `@supabase/supabase-js` client (no cookies, `persistSession: false`) used by every function in
`lib/story/public-queries.ts` (including new cookie-free duplicates of the lookup-table reads,
`listPublicRegions`/`listPublicDestinations`/`listPublicTags`, kept separate
from `lib/story/active-lookups.ts` so the authoring UI's existing cookie-bound queries are
untouched). This is what lets `/` and `/sitemap.xml` (revalidate 60/3600) actually build as static
(`○`) routes.

The other four public routes all show `ƒ` in the build table, but for two different reasons, and
only one of them means "not cached" (corrected 2026-08-31 — this section previously lumped all four
together and claimed `revalidate` had no practical effect on any of them):

- `/stories/[id]` and `/contributors/[slug]` show `ƒ` and are **not cached across requests** — they
  re-query on every request. **Corrected 2026-09-14, and this is the second correction to this
  bullet**: the 2026-08-31 pass claimed they were "genuinely ISR-cached per path at runtime" and
  told readers to leave their `revalidate = 60` exports alone. That was wrong, and it was wrong in
  the direction that costs you: checked against the build's own
  `.next/prerender-manifest.json`, which is the authority here, `/` appears at
  `initialRevalidateSeconds: 60` and `/costs` at `3600`, and the `dynamicRoutes` map is **empty** —
  neither of these two routes is in it at all, so their `revalidate` exports never engaged. Both
  exports are now gone (the language cookie made every route dynamic regardless), and the reads
  behind these pages are deliberately **uncached**. Do not "restore" a window here on the strength
  of a comment: there was never one to restore, and adding one puts up to a minute of staleness on
  a story that was just taken down (Engineering Rule 12). Read the manifest, not the prose.
- `/stories` and `/contributors` `await searchParams` (filter state and the keyset pagination
  cursor respectively), which forces per-request dynamic rendering in the App Router independent of
  the Supabase client used. A `revalidate` export there is a **silent no-op**, so both have been
  removed and replaced with a comment saying why, to stop anyone re-adding them. These two pages are
  always fresh, and they pay for it: `/stories` issues four Supabase round trips per visit (regions,
  destinations, tags, stories) plus middleware's `get_published_story` existence
  check, on every single request. Making it genuinely cacheable would mean moving the filtering
  client-side — a separate, larger piece of work, not yet scheduled.

`createStoryReport()`
(the one mutation this prompt's UI performs) still goes through the cookie-bound server client,
since it genuinely needs the caller's session.

### A public per-row 404 gap — the same failure mode, found again

`app/(public)/stories/[id]/page.tsx` and `app/(public)/contributors/[slug]/page.tsx` each call a
plain `notFound()` for a non-existent slug — live-verified via Playwright to still return HTTP 200
(the exact same "a page-based `notFound()` deep in an RSC tree doesn't set a real HTTP status"
failure mode already documented above for `/editorial` and the Prompt 4 Sub-phase 5 per-row leaks).
Not a security leak this time (a public row is public either way), but a real correctness bug
against both the brief's "denial of ... non-existent ... content" requirement and basic SEO hygiene
(a 200 for a dead link is a soft-404, and this project's own sitemap/robots work would be
undermined by serving one). Fixed the same proven way: `proxy.ts` gained
`publishedStoryExists()`/`publicContributorExists()` (calling `get_published_story`/
`get_public_contributor` — anon-safe, no auth needed) and matches `/stories/:id` /
`/contributors/:slug` in its matcher, returning a small real-HTML 404 (`publicNotFound()`, status
404, distinct from the flat JSON `flatNotFound()` staff routes use — a public 404 is not a stealth
response, so it gets a readable page instead) before any RSC render can commit a 200. `/stories/new`
is explicitly excluded from the story-slug check (a real static route, not a slug) since the
existing sign-in-redirect logic already runs first for signed-out visitors but a signed-in visitor
reaches the new check too. This adds one DB round trip per public detail-page request in
middleware, on top of the page component's own (unavoidable) fetch of the same row — the same
"correctness over the redundant-query cost" tradeoff already accepted for the private per-row cases.

### Search

`story_revisions.search_vector` (generated `tsvector`, title weighted `'A'`, excerpt weighted
`'B'`) with a GIN index, matched via `websearch_to_tsquery`. Uses Postgres's `'simple'` text-search
configuration, not `'english'` — deliberate: titles/excerpts are full of NZ place names, Māori
terms, and personal names that English stemming/stopword rules would mangle; `'simple'` still
tokenizes and case-folds, just skips stemming (documented tradeoff: less recall on English
word-form variants). One real, live-confirmed quirk this surfaced: a hyphenated query string (e.g.
a slug fragment) is parsed by `websearch_to_tsquery` as a strict phrase requiring the _entire_
hyphenated compound to exist as one lexeme in the target document — a partial hyphenated substring
of a longer hyphenated title therefore never matches, confirmed directly against the live database.
Space-separated queries (real user search terms) are unaffected — they AND-match regardless of
word order, verified the same way. Basic Postgres full-text over title+excerpt only, not a
dedicated search service — appropriate at this scale, a documented scaling note rather than an
oversight.

### Caching and invalidation — what exists today, and what Prompt 6 must call

`lib/story/public-cache.ts` exports `invalidateStoryPublicCache(slug)` /
`invalidateContributorPublicCache(slug)` (`revalidatePath` on the detail page, the index, `/`, and
`/sitemap.xml`). Deliberately **not** called from `lib/story/moderation.ts#archiveStory()` or
`lib/story/mutations.ts#revokePublicationConsent()` themselves — `revalidatePath`/`revalidateTag`
belongs at the Server Action/Route Handler orchestration boundary that calls a reusable
domain/repository function, not inside the function itself. Grepped and confirmed at the time of
writing: neither function has any real UI caller yet (Prompt 6, not started, is what will add the
actual publish/archive Server Actions). Until then, the only real mechanism keeping public pages
eventually consistent is the `export const revalidate = 60` on `/`, `/stories/[id]` and
`/contributors/[slug]` (the two index pages `/stories` and `/contributors` are forced dynamic and
carry no `revalidate` — they are already fresh on every request and need no invalidation; see the
"cookie-free public client" section above) and `revalidate = 3600` on
`/sitemap.xml`. Every future Server Action that calls `finalize_story_publication()`, `archiveStory()`,
or `revokePublicationConsent()` successfully must call the matching helper immediately after — see
the doc comment in `lib/story/public-cache.ts` for the exact call sites. Since 2026-11-25 the two
story helpers purge the CDN's photos and `invalidateStoryPagesOnly()` /
`invalidateStoryListingPagesOnly()` / `invalidateContributorPublicCache()` do not; a visibility
change must use the purging ones (docs/google-drive-integration.md, "Caching for published media").

### Reporting UI

The backend (`create_story_report`, `story_reports_category_check` matching exactly the required 6
categories, the reporter-story-open partial unique index) was already fully built in Prompt 3 with
no UI caller — Prompt 5 added only `components/story/report-story-form.tsx` +
`app/(public)/stories/[id]/actions.ts#reportStoryAction`. Deliberately starts closed with no auth
check of its own: the story detail page itself never calls `getCurrentUser()` (keeping it as close
to static as the forced-dynamic constraints above allow), so a visitor's auth state is discovered
only when they submit — `createStoryReport()`'s existing "You must be signed in" error becomes a
`needs-sign-in` UI state rather than a page-level redirect. A duplicate open report (Postgres
`23505` on the partial unique index) and a genuine success resolve to the identical neutral
confirmation, never revealing report state to the caller (per docs/content-governance.md's private
reporter identity requirement).

### A real bug class found again: bare-identifier ambiguity in a function with no real caller

`list_published_stories()`'s lateral consent-lookup subquery (`where story_id = s.id`, inside `join
lateral (select * from story_publication_consents where ...)`) is bare — and
`list_published_stories()`'s own `returns table (story_id uuid, ...)` makes `story_id` an implicit
PL/pgSQL variable across the whole function body, the exact bug class already fixed twice before in
this codebase (`20260803091000`, `20260804092500`). This exact line was already fixed correctly
once, in `20260803091000` (`spc.story_id = s.id`) — but Prompt 5's `DROP FUNCTION` + `CREATE
FUNCTION` (needed for the new return columns) was authored from an earlier, pre-fix copy of the
function body and silently reintroduced the bare form. Never caught by `npm run test:rls` (the
existing 33 tests never actually called `list_published_stories` — the page it powers was a
placeholder until this prompt) — found live by `app/sitemap.ts`'s build-time call, `list_published_stories`'s
first-ever real caller. Fixed in a corrective migration, `20260805100400`, restoring the qualified
form. Lesson reaffirmed: when reconstructing a function via `DROP`+`CREATE`, diff against the
_current_ live signature/body (e.g. via `pg_get_functiondef`), never a possibly-stale copy carried
over from an earlier read.

## Editorial and moderation workspace backend (Prompt 6 Stage 1)

Backend/migrations only — no UI (`app/(moderation)/`, `app/(editor)/` routes are untouched this
stage; Stage 2 owns the queue/review pages). Eight new migrations
(`20260805100500`–`20260805101200`), all reviewed against Engineering Rules 2, 3, 10–14 but **not**
pushed to the linked hosted project this stage — see
[docs/implementation-status.md](implementation-status.md) "Prompt 6 detail — Stage 1" for exactly
what remains to be pushed and live-verified with explicit go-ahead.

### Archive/unpublish reason, and a new minimal audit table

`archive_story(p_story_id, p_expected_version)` gained a required `p_reason text` and optional
`p_note text` (`20260805100500`) — a `DROP FUNCTION`/`CREATE FUNCTION`, since a required parameter
changes the signature. Rather than force this into `moderation_actions` (which requires a
`revision_id` and a `story_revision_status` `new_status` — archiving is a story-level lifecycle
event with no revision or `story_revision_status` value of its own), a new minimal append-only table,
`story_publication_state_actions` (`story_id`, `actor_id`, `action_type` in
`('archived', 'consent_withdrawn')`, `reason`, `note`, `created_at`), was added instead. A `CHECK`
constraint enforces the reason requirement at the table level, not merely inside `archive_story()` —
so the "archiving requires a reason, withdrawal doesn't" invariant can't silently drift even if a
future function also ever inserts an `'archived'` row.
`revoke_publication_consent()` (contributor-initiated withdrawal) gained a matching audit insert with
**no reason parameter added** — it must stay reason-free per docs/content-governance.md.

### Editorial reassignment

`reassign_editorial_story(p_story_id, p_editor_id, p_note, p_expected_version)`
(`20260805100600`) — restricted to `source_kind = 'editorial_import'` stories only (self-service
stories have no "prepared by" editor concept to reassign; grepped every self-service authoring
function and confirmed none ever sets `assigned_editor_id`). Authorization: an admin may reassign any
such story to any user independently verified (via `has_role()`, never trusted from the caller) to
hold `editor` or `admin`; a non-admin editor may only **claim** a currently-unassigned story for
themselves or **hand off** a story currently assigned to them — never reassign a story assigned to a
different editor, mirroring `mark_editorial_draft_awaiting_approval()`'s existing
`assigned_editor_id = auth.uid() or admin` pattern rather than inventing a new authorization shape.
Locks and version-checks the story row first, records an `editorial_actions` row
(`action_type = 'reassigned'`). **A real gap found while writing this, left unfixed (out of scope for
Stage 1)**: `create_editorial_import_draft()` always resolves `p_assigned_editor_id` via
`coalesce(p_assigned_editor_id, auth.uid())`, so there is currently no RPC path that leaves
`assigned_editor_id` null on an editorial-import story — the "unclaimed pool" branch this function
and `list_editorial_queue()` (below) both support can never actually be exercised against a story
created through today's real API. Flagged, not fixed, since adding an "unassign" capability is scope
creep beyond what Stage 1 asked for.

Note: the brief's literal parameter list (`p_note text default null, p_expected_version integer`)
is not valid PostgreSQL — a parameter without a default cannot follow one that has a default in a
positional signature. `p_expected_version` is declared `integer default null` and the function raises
explicitly if it is null, which preserves "required in practice" while staying syntactically valid.

### Report internal notes and serious-category enforcement

New `story_report_notes` (`20260805100700`) mirrors `moderation_action_notes`'s shape exactly —
staff-insert-only, no update/delete, RLS enabled with zero policies, no direct grants. `resolve_report()`
(`DROP FUNCTION`+`CREATE FUNCTION` — a new parameter changes the signature) gained an optional
`p_internal_note`, now **required** when closing (`resolved`/`dismissed`, never on the `reviewing`
transition) a report whose `category` is one of `misinformation`, `unsafe_employment_advice`,
`harassment`, `copyright_privacy`; `spam_commercial`/`other` stay optional. The existing "can't
re-resolve an already-closed report" invariant is unchanged. A new `get_report_notes(story_report_id)`
reader (moderator/admin only) is the only other way to read the table besides `resolve_report()`'s own
insert — never folded into `list_reports_for_staff()`'s return shape.

### Moderation queue rebuild

`get_moderation_queue()` (`20260805100800`, `DROP FUNCTION`+`CREATE FUNCTION` — return shape changes)
gained `p_status` (`'submitted'` default — the real actionable queue — or `'recently_reviewed'`, a
distinct branch over `moderation_actions` ordered by `created_at desc`), `p_source_kind`,
`p_region_id`, `p_work_type_id`, `p_consent_method`, `p_date_from`/`p_date_to`, and pagination
(`p_limit` clamped to `[1, 50]` matching `list_published_stories()`'s convention, `p_offset`), plus
`is_replacement boolean` (`published_revision_id is not null` at query time) and `submission_kind text`
(`'first' | 'replacement' | 'resubmission'`). **Judgment call, documented in the migration's own SQL
comment**: `submission_kind` prioritizes `'resubmission'` over `'replacement'` — if the story has any
prior terminal revision (`rejected`/`changes_requested`/`withdrawn`) with a lower `revision_number`
than the row being labelled, it's a resubmission regardless of whether it's also technically a
replacement of a live publication. Total row count is returned as a `count(*) over()` window column
rather than a separate count function — one round trip, consistent with `list_published_stories()`'s
Prompt 5 "everything a caller needs in one call" precedent. Ordering is deterministic
(`submitted_at asc, revision_id asc` for the submitted branch; `created_at desc, id asc` for
recently-reviewed).

### Moderator review data — split across purpose-built functions, not one growing table

Per the brief's own suggestion, `get_story_for_moderator(p_revision_id)` (`20260805100900`,
`DROP FUNCTION`+`CREATE FUNCTION`) was rebuilt rather than widened further: it now returns full
publishable content (title/excerpt/content_json/trip dates/trip_year/travel_style/expense), a
**consent snapshot** joined directly from `story_publication_consents` on `revision_id` (unique per
revision — never a live `contributors` join, so attribution/confirmation-method/image-rights fields
can never leak `linked_user_id`/`created_by`), and a path-free media list
(`alt_text`/`caption`/`is_cover`/`sort_order`/`processing_state`, same "no storage path" convention as
`get_story_preview()`). Moderation-action history moved to a new `get_story_moderation_history(story_id)`;
editorial-prep history to a new `get_story_editorial_history(story_id)` — moderators are allowed to see
this for review purposes, but it stays a distinct function/call, never merged into the editor-only
`get_story_for_editor()`. `list_reports_for_staff()` (below) gained a `p_story_id` filter instead of a
separate "reports for a story" function. A new `get_published_revision_snapshot(story_id)`
(moderator/admin only) returns the currently-published revision's content for diffing against a
replacement under review.

### Narrowed moderator access to `contributors`

The Prompt 2 "known trade-off" (moderator row-level, not column-level, visibility into `contributors`)
is resolved for real, not merely narrowed further: `20260805101000` drops the
"contributors: staff read all contributor records" policy and replaces it with an editor/admin-only
equivalent. Grepped the whole repo for `.from("contributors")` before making this change — the only
call sites are a contributor's own self-service identity actions (already covered by the separate
owner policy) and the editorial contributor list/creation flow (editor/admin, already covered by the
new policy). No moderator-reachable code path anywhere touches `contributors` directly once
`get_story_for_moderator()` sources attribution from the consent snapshot instead — removing the
access entirely was simpler and safer than building the column-restricted view the original risk note
considered.

### Reports queue and editorial queue

`list_reports_for_staff()` (`20260805101100`, `DROP FUNCTION`+`CREATE FUNCTION` — new parameters
change the signature) gained `p_category`, `p_date_from`/`p_date_to`, `p_story_id`, and pagination
(`p_limit` clamped, `p_offset`), deterministic order (`created_at desc, id asc`). `story_report_notes`
is never joined into this function's return.

New `list_editorial_queue(p_status, p_search, p_limit, p_offset)` (`20260805101200`) does **not**
replace `list_assigned_editorial_stories()` — grepped and confirmed `app/(editor)/editorial/page.tsx`
still calls it directly, so it's kept unchanged. Covers `awaiting_contributor_approval`/
`changes_requested`/every other `lifecycle_status` filter value, scoped to: admin sees every
`editorial_import` story regardless of assignment; a non-admin editor sees stories assigned to them
plus the (currently unreachable, see "Editorial reassignment" above) unclaimed pool. `p_search` is a
simple `ilike` substring match on title/slug — deliberately not the `websearch_to_tsquery` machinery
`list_published_stories()` uses for public search, since a small internal staff tool doesn't need it.

### Concurrency/idempotency discipline, reconfirmed

Every new/changed function in this stage follows the same discipline `finalize_story_publication()`
and the narrowed `moderate_revision()` already established: `archive_story()` (already
version-checked, reason validation added without weakening it), `reassign_editorial_story()` (row
lock + version check, explicit "stale version" exception), `resolve_report()` (already locks and
rejects re-resolving a closed report — that invariant is untouched, only the note requirement is
added). No function in this stage introduces a new state-machine transition that could race against
an existing one; the queue-reading functions (`get_moderation_queue()`, `list_reports_for_staff()`,
`list_editorial_queue()`) are all `stable`, read-only, and take no lock.

## Moderation/editorial workspace UI and orchestration (Prompt 6 Stage 2)

Builds the real UI/orchestration layer on top of Stage 1's backend — no new migrations were
required for the queue/review pages or Server Actions themselves, but two small, targeted gaps
found while wiring them up ARE new migrations. **Editorial update (Prompt 6 Stage 3): both were
since pushed and `test:rls`-verified** — the "NOT pushed this stage" framing below reflects the
state at the moment Stage 2 was written; see docs/implementation-status.md "Prompt 6 detail — Stage
1" for the confirmation that all 10 migrations (this pair included) are live, and "Prompt 6 detail
— Stage 3" for the `callUntypedRpc()` cleanup this made possible.

### `app/(moderation)/moderation/route.ts` deleted, replaced with real pages

A Route Handler and a page cannot coexist at the same route segment, so this was an explicit
delete-then-create. `app/(moderation)/moderation/layout.tsx` mirrors
`app/(editor)/editorial/layout.tsx` exactly (the entire moderator/admin role check happens
synchronously at the top of a plain, non-streaming Server Component with no Suspense boundary
under it) — still only a defense-in-depth backstop; `proxy.ts`'s new `STAFF_MODERATION_PATH` check
is what actually guarantees the real 404 for a signed-out or wrong-role visitor, for the same
"a page-based `notFound()` can flush a 200 before it attaches" reason `STAFF_EDITORIAL_PATH`
already documents.

### Review page `[id]` param: revision_id, not story_id

`app/(moderation)/moderation/stories/[id]/page.tsx` uses a **revision id**, not a story id.
`get_story_for_moderator()`'s own key is `revision_id`, and the brief's own emphasis on reviewing
"the exact submitted revision" is unambiguous with a revision-id URL in a way a story-id URL isn't
(a story can have several revisions across its lifetime — rejected, changes_requested,
resubmitted — so "the story's current revision" would need an extra lookup that doesn't exist as a
moderator-scoped function today). `story_id` (needed for moderation/editorial history and reports,
none of which are keyed by revision) is derived from the fetched row, never re-parsed from the URL.

### A genuine gap found while wiring this up: `get_story_for_moderator()` had no `slug`/`story_version`

Neither field is exposed by ANY moderator-accessible function as of Stage 1: `stories` carries no
RLS policies at all (every access is a `SECURITY DEFINER` function), and `get_story_for_editor()` is
editor-assigned/admin scoped, not moderator. The review page's real approve/archive Server Actions
structurally need both — `slug` to call `invalidateStoryPublicCache()` after a successful
publish/archive, `story_version` for `archive_story()`'s/`reassign_editorial_story()`'s required
`expectedVersion` optimistic-concurrency parameter. `supabase/migrations/20260805110000_moderator_story_detail_slug_version.sql`
(DROP+CREATE, diffed against the current live body per this codebase's own "never reconstruct from a
stale copy" lesson) adds both columns. **Since pushed** (see docs/implementation-status.md "Prompt 6
detail — Stage 1"/"Stage 3") — `npm run supabase:types:linked` was regenerated afterward, and
`lib/story/moderation.ts#getStoryForModerator()`'s temporary `callUntypedRpc()` call (Stage 1's own
escape hatch) has since been converted back to a plain typed call, same cleanup Stage 1 already did
once for itself.

### Per-row moderation-existence check: a new, deliberately narrow RPC

`proxy.ts`'s `/moderation/stories/[revisionId]` per-row check calls a new
`can_view_moderation_review(p_revision_id)` (moderator/admin only, existence-only — returns just the
revision id if it exists and the caller holds an allowed role), added by
`supabase/migrations/20260805110100_moderation_review_existence_check.sql` (also **since pushed**).
Deliberately not a reuse of `get_story_for_moderator()` itself: that function builds the entire
review payload (content_json, consent snapshot, a `jsonb_agg` of every attached media item) on every
call — reusing it in middleware would mean fetching that whole payload on every request just to
decide a 404, exactly the cost the brief called out to avoid. This function intentionally does not
filter on `revision_status`, since a moderator must be able to keep viewing a review page after a
decision is made (moderation history, the `recently_reviewed` queue).

### Approve-flow orchestration: begin → copy media → finalize, with an explicit partial-failure contract

The looping/partial-failure decision is factored into a pure(-ish), unit-tested function,
`lib/story/publish-orchestration.ts#runApproveOrchestration()`, injected with the three real
side-effecting operations (`beginStoryPublicationAttempt`, `copyStoryMediaToPublic`,
`finalizeStoryPublication`) by the Server Action
(`app/(moderation)/moderation/stories/[id]/actions.ts#approveStoryAction()`). Contract: only media
whose `processingState !== 'promoted'` is copied (this also naturally retries a `promotion_pending`
item, which `begin_story_media_copy_attempt()`'s own idempotent branch handles); if ANY copy fails,
the loop stops immediately and `finalizeStoryPublication()` is never called — the attempt is left in
its recoverable `active` state (a later retry of the whole orchestration resumes the same attempt,
see "Publication attempts" above, or an explicit reject/changes-requested via
`moderateRevision()`, can still resolve it cleanly, since `moderate_revision()` already abandons an
active attempt and reverts any `promotion_pending` media back to `processed`). A `finalize` failure
is reported the same way (attempt id surfaced, nothing silently swallowed). `invalidateStoryPublicCache(slug)`
is called by the Server Action ONLY after the orchestration reports `{ ok: true }` — never inside the
orchestration function itself, matching `lib/story/public-cache.ts`'s own "call at the orchestration
boundary, not inside a reusable domain function" rule.

### Archive/reject Server Actions

`archiveStoryAction()` re-derives the story's slug server-side via `getStoryForModerator(revisionId)`
rather than trusting a client-supplied slug (Engineering Rule 2) — this is the only moderator-
accessible slug source as of this stage's `get_story_for_moderator()` extension above.
`moderateDecisionAction()` (reject/changes_requested) requires a non-empty `userFacingReason`,
Zod-validated in the new `lib/validation/moderation.ts`. Every action independently re-derives
`getCurrentUserRole()`/`resolveStaffAccess()`, matching `app/(editor)/editorial/[id]/editorial-actions.ts`'s
established convention — never trusting the route group's layout guard alone.

### Editorial workspace: `list_editorial_queue()` wired in, reassignment, editorial-history panel

`app/(editor)/editorial/page.tsx` now calls `listEditorialQueue()` (status filter + free-text search

- pagination, via `count(*) over()`'s `total_count`) instead of the flat, unfiltered
  `listAssignedEditorialStories()` — a single filterable view rather than separate tabs, since
  `list_editorial_queue()`'s own `p_status` parameter already covers every `lifecycle_status`
  generically. `app/(editor)/editorial/reassign-actions.ts` wraps `reassignEditorialStory()`, editor/
  admin only; a non-admin editor's out-of-rule reassignment attempt is not pre-filtered out of the UI —
  `reassign_editorial_story()`'s own rejection message is surfaced verbatim, per the brief. The
  reassignment form (`app/(editor)/editorial/reassign-form.tsx`) takes a raw target-editor-id field,
  not a picker — **no staff-directory listing function exists anywhere in this codebase** (grepped) to
  safely populate a name-based dropdown; flagged as a real, pre-existing gap below, not fixed (adding
  one is a judgment call beyond this stage's scope). `getStoryEditorialHistory()` is now rendered via a
  new `app/(editor)/editorial/editorial-history-panel.tsx` on `app/(editor)/editorial/[id]/edit/page.tsx`,
  in every state the page can render (draft, awaiting-contributor-approval, not-editable) — kept
  strictly read-only and separate from the moderation-history section on the moderator's review page,
  per Engineering Rule 5.

### Route protection

`STAFF_MODERATION_PATH` in `proxy.ts` mirrors `STAFF_EDITORIAL_PATH` exactly (moderator/admin role
check, identical flat 404 for signed-out and wrong-role). `MODERATION_REVIEW_PAGE_PATH` (exact-match
only, same reasoning as `STORY_EDIT_PAGE_PATH`/`EDITORIAL_EDIT_PAGE_PATH`) gates
`/moderation/stories/[revisionId]` via the new `can_view_moderation_review()` RPC above.

### Diff view

The replacement/resubmission diff on the review page is a plain before/after two-column render
(`get_published_revision_snapshot()` vs. the submitted revision), both through the existing
`ContentBlockRenderer` component — no diff algorithm or library was added (Engineering Rule 20: no
existing diff library in this codebase, and a block-by-block before/after render is sufficient per
the brief's own instruction not to over-build this).

### Safe links

The only user-supplied link surface reachable from this page is `content_json`'s own link marks,
already routed through `ContentBlockRenderer`, which — per that component's own doc comment — relies
on `href` having already been validated by `isSafeHref()` (`lib/validation/story.ts`) at write time
and never re-validates at render time. No other field this stage's review page renders
(attribution/consent/report fields, etc.) is treated as a clickable link, so no second call site for
`isSafeHref()` was needed; noted here rather than fabricating one.

### Tests

`lib/validation/moderation.test.ts` (queue search-param parsing — every field parses independently,
never throws, same convention as `lib/validation/discovery.test.ts`; Zod schema edge cases for the
required-reason fields). `lib/story/publish-orchestration.test.ts` (the approve-flow partial-failure
contract above, fully unit-tested with injected fakes — no real Supabase/storage involved).
`tests/e2e/moderation.spec.ts` added, following `tests/integration/story-rls.integration.test.ts`'s own
fixture-creation pattern (direct RPC calls through a signed-in client) for speed/reliability rather
than a slower, more brittle UI-driven fixture flow — **not run this session**, since this stage's two
new migrations are unpushed (same live-migration precondition every other Prompt-6-touching e2e spec
in this repo has needed before it could run for real).

## Reports triage and operational hardening (Prompt 6 Stage 3)

The final stage of Prompt 6 — a dedicated reports-triage workspace, a real moderator-facing
guidelines document, and a recovery-hardening review. **No new migration was required**: every RPC
this stage's UI calls (`listReportsForStaff()`, `resolveReport()`, `getReportNotes()`,
`create_story_report()`) already exists and was already pushed/`test:rls`-verified in Stage 1 — this
stage is UI/orchestration/documentation only, the same shape Stage 2 was for the queue/review pages.

### Reports-triage queue and detail pages

`app/(moderation)/moderation/reports/page.tsx` — filterable (status/category/date-range, same
GET-searchParams convention as the stories queue), paginated queue over `listReportsForStaff()`.
`lib/validation/moderation.ts` gained `parseReportsQueueSearchParams()`/`REPORTS_QUEUE_PAGE_SIZE`,
mirroring `parseModerationQueueSearchParams()`'s "every field parses independently, never throws"
convention exactly. Pagination here is a simple "did we get a full page" heuristic
(`rows.length === REPORTS_QUEUE_PAGE_SIZE` implies a next page), not a `total_count` window column
— `list_reports_for_staff()` `returns setof public.story_reports` (confirmed by reading the live
migration body), unlike `get_moderation_queue()`/`list_editorial_queue()`, which both added a
`count(*) over()` column. Adding one here would itself be a new migration, out of scope for a stage
that otherwise needs none.

**Judgment call on the review-page link target:** each report row links to
`/moderation/stories/[report.published_revision_id]`, not a re-derived "story's current submitted
revision." `story_reports.published_revision_id` is snapshotted once, at report-creation time
(`create_story_report()` requires the target to currently be public/published, and inserts the
story's live `published_revision_id` at that moment), and is never updated afterward (the column's
FK is `on delete restrict`, and no function ever writes to it after insert — grepped). This is
deliberately the correct target: a report is about what a reader actually saw and flagged, i.e. the
live published content, not whatever unrelated draft/replacement might separately be in flight for
the same story. Confirmed both `get_story_for_moderator()` and `can_view_moderation_review()` place
no `revision_status` filter on their lookups (read both function bodies directly), so this link
resolves correctly regardless of whether that revision is still the current publication or has since
been superseded — exactly what a moderator triaging a historical report needs to see.

`app/(moderation)/moderation/reports/[id]/page.tsx` is a dedicated detail/resolution page (not an
inline expand on the queue row) — same "own page, own `actions.ts`" shape as
`app/(moderation)/moderation/stories/[id]/`, chosen so it has its own bookmarkable URL and Server
Action target. **A genuine constraint found while wiring this up**: `list_reports_for_staff()` has
no by-report-id filter (only status/category/date-range/story — confirmed by reading its full
parameter list), and its `p_limit` is clamped to `[1, 50]` server-side, so an unscoped "fetch
everything and find the matching id" would silently miss any report past the first page. Rather than
add a new by-id RPC for this (a new migration, out of this stage's otherwise-zero-migration scope),
the detail page requires a `storyId` query parameter — populated by the queue page's own link, which
already has `row.story_id` in hand — and re-fetches scoped with the existing `p_story_id` filter,
the same filter the story review page already uses for a story's own reports. A direct/bookmarked
visit without `storyId` gets a clear "go back to the queue" message rather than an unscoped scan or
a confusing 404.

`getReportNotes()`'s result (private internal notes) is read only inside this page, server-side —
grepped the whole repo and confirmed this is the only call site anywhere. It is never passed through
any prop, cache, or response reachable from a reporter/contributor/public surface; the resolution
form (`resolve-form.tsx`) never receives note _contents_ from a prior report, only the category/
current status needed to compute whether a note is required for the next transition.

### Resolution Server Action and the note-requirement mirror

`app/(moderation)/moderation/reports/[id]/actions.ts#resolveReportAction()` — same independent
`resolveStaffAccess(await getCurrentUserRole(), ["moderator", "admin"])` re-check every other Server
Action in this route group performs, Zod-validates via the existing `resolveReportSchema`, calls
`resolveReport()`. A new pure helper, `reportNoteRequired(category, status)` in
`lib/validation/moderation.ts`, mirrors `resolve_report()`'s own note-requirement rule (non-empty
note required only when closing — `resolved`/`dismissed`, never `reviewing` — one of the four
serious categories) for the client-side `required` attribute on the note textarea
(`resolve-form.tsx`). This is a fast/friendly UI check only; `resolve_report()` itself remains the
actual, non-bypassable source of truth (Engineering Rule 3) — unit-tested directly in
`lib/validation/moderation.test.ts` against every combination (serious/non-serious ×
reviewing/resolved/dismissed).

### Per-row existence check: a deliberate, documented gap

`STAFF_MODERATION_PATH` in `proxy.ts` already gates `/moderation/reports` and
`/moderation/reports/[id]` with the same flat moderator/admin role check as every other
`/moderation` route — this fully covers authorization here, since (unlike a story's editor-scoped
draft) **any** moderator/admin may view **any** report; there is no per-row authorization narrower
than role to enforce. What the established `MODERATION_REVIEW_PAGE_PATH`/
`can_view_moderation_review()` pattern additionally buys the story review page is a real HTTP 404
for a nonexistent _id_, guarding against the documented "a page-based `notFound()` deep in an RSC
tree doesn't always set a real HTTP status" bug class this codebase has found and fixed more than
once (public story/contributor pages, the editorial/self-service edit pages). `/moderation/reports/
[id]` has no equivalent middleware-level existence check — adding one would need a new,
narrow "does this report exist" RPC (there isn't one today), which is a new migration, and this
stage otherwise needs none. **Flagged as a real, accepted gap, not silently built around**: the
practical risk is low (the affected population is already role-gated to moderator/admin only, so
this is a possible wrong-status-code edge case for a same-role staff member hitting a bogus id, not
a cross-role information leak), but a future stage adding any new per-row moderation RPC should
consider folding a lightweight existence check in at the same time.

### Recovery hardening

Reviewed against the brief's own list of recovery scenarios:

- **Partial public-media copy / failed finalization**: `runApproveOrchestration()`'s existing
  stop-and-leave-`active` contract (see "Approve-flow orchestration" above) is sufficient as-is — a
  moderator re-clicking "Approve and publish" on the same review page naturally retries the whole
  begin→copy→finalize loop, and `begin_story_publication_attempt()`/`finalize_story_publication()`
  are both re-entrant by design (already-`promoted` media is skipped by the copy loop's own
  `processingState !== 'promoted'` filter). **Corrected 2026-11-25:** this was not true until
  `20261125100000_resume_active_publication_attempt.sql`. `begin` raised "already has an active
  publication attempt" on every retry; it now returns the active attempt instead. No new UI was added for
  this — the brief's own framing ("versus just re-clicking Approve") already anticipated that this
  is likely sufficient, and confirming that by re-reading `publish-orchestration.ts` and its test
  file was this session's actual verification step, not new code.
- **Orphan copy-attempt/reservation objects**: already covered by Prompt 4's
  `supabase/migrations/20260804090800_maintenance_reconciliation_functions.sql` (service_role-only
  `maintenance_cancel_abandoned_reservation()`/`maintenance_resolve_orphaned_copy_attempt()`) plus
  `scripts/cleanup-abandoned-media-uploads.mjs` — confirmed these still exist and are unchanged;
  nothing rebuilt.
- **Repeated approval requests**: idempotent by design, confirmed by re-reading
  `begin_story_publication_attempt()` (a partial unique index allows only one active attempt per
  revision) and `finalize_story_publication()` — not re-litigated.
- **Archive/withdrawal cleanup retries**: both `archive_story()` and `revoke_publication_consent()`
  lock and version-check the story row before acting, and their audit inserts
  (`story_publication_state_actions`) are a plain append, not a state machine with its own
  failure mode — confirmed idempotent-enough (a retried archive on an already-archived story simply
  fails the version/state check with a clear error, it doesn't corrupt anything), not re-litigated.
- **Cache-invalidation failure — a real, found gap, fixed this stage**:
  `app/(moderation)/moderation/stories/[id]/actions.ts` called
  `invalidateStoryPublicCache(slug)` directly (no `try`/`catch`) immediately after a successful
  `approveStoryAction()`/`archiveStoryAction()` database mutation. `invalidateStoryPublicCache()`
  calls Next's `revalidatePath()` several times in a row; if that ever throws (a framework-level
  hiccup unrelated to whether the underlying publish/archive succeeded), the exception would
  propagate out of the Server Action, surfacing as an unhandled error to the moderator even though
  the DB mutation had already committed — a successful publish/archive would look like a failure.
  Fixed with a new `invalidatePublicCacheSafely(slug, action)` wrapper in that same file: catches
  and logs (via the new `lib/log.ts#logStaffAction()`, below) rather than letting the exception
  propagate, so a cache-invalidation hiccup can never mask a successful mutation. The fallback if
  on-demand invalidation itself fails is the `revalidate = 60` window on `/`, `/stories/[id]` and
  `/contributors/[slug]`; `/stories` and `/contributors` are dynamic and self-correct immediately
  (documented in `lib/story/public-cache.ts`'s header comment).

### Minimal structured operational logging

Grepped the whole repo first (no `console.error`/logger convention exists anywhere outside test
files) — this stage adds one new, deliberately small module, `lib/log.ts#logStaffAction()`, a single
function taking `{ actor, action, target, outcome, detail? }` and emitting one JSON line via
`console.log`/`console.error` depending on outcome. This is operational visibility only, not a
second audit system — the DB audit tables (`moderation_actions`, `editorial_actions`,
`story_publication_state_actions`, `story_reports.handled_by`/`handled_at`) remain the actual source
of truth for "what happened and why." Never logs story bodies, secrets, tokens, or private note
contents — only a fixed actor id/action name/target id/outcome, matching this app's existing
audit-table philosophy. Wired into every protected action this stage touches: `approveStoryAction()`,
`moderateDecisionAction()`, `archiveStoryAction()` (all in `stories/[id]/actions.ts`),
`reassignEditorialStoryAction()` (`app/(editor)/editorial/reassign-actions.ts`), and the new
`resolveReportAction()`.

### Tests

`lib/validation/moderation.test.ts` gained coverage for `parseReportsQueueSearchParams()` (same
never-throws convention as the other two queue parsers), `resolveReportSchema`, and the new
`reportNoteRequired()` pure helper across every serious/non-serious × reviewing/resolved/dismissed
combination. No new RPC was added, so `tests/integration/story-rls.integration.test.ts` needed no
changes — Stage 1's own report-note/resolution coverage already exercises every RPC this stage's UI
calls. `tests/e2e/reports-triage.spec.ts` added, following `tests/e2e/moderation.spec.ts`'s own fixture pattern
(direct RPC calls through a signed-in client) — **not run this session**: unlike Stage 1/2, this
spec needs no unpushed migration to become runnable, but it still needs the same live-project
`SUPABASE_RLS_TEST_*` credential pool every other real e2e spec in this repo requires, and this
session does not run Playwright against the live project regardless.

## Content readiness, operational metrics, and launch tooling (Prompt 7)

Operational tooling for onboarding the founding catalogue safely — a per-story readiness
checklist, privacy-conscious admin counts, advisory (non-blocking) content-quality checks, a
same-story duplicate-image warning, an explicit "what's public" summary shown to a contributor
before they approve, and three new runbook docs. No bulk publication was built — every story is
still reviewed individually, per the brief's own constraint (see "No bulk publication" below).

### Two new migrations

- `supabase/migrations/20260806090000_content_readiness_and_metrics.sql` — new append-only
  `story_launch_verifications` table (RLS enabled, zero policies, same convention as every other
  story-domain table) + `record_story_launch_verification()` (editor/moderator/admin, requires the
  target story to actually be `published`, purely observational — it never touches
  `lifecycle_status` or any publication column); `get_content_readiness_queue()` (editor/moderator/
  admin, one row per story with every checklist signal computed from existing tables); and
  `get_operational_metrics()` (editor/moderator/admin, seven aggregate counts only — no per-user or
  per-story breakdown). Two disclosed simplifications, documented in the migration's own header
  comment rather than left implicit: (1) the brief's "attribution choice confirmed" / "publication
  consent complete" / "contributor approval complete" collapse to one boolean,
  `publication_consent_complete`, because `submit_revision_with_consent()` records all three
  atomically in one `story_publication_consents` row — there is no separate schema state to
  distinguish them; (2) `alt_text_complete` is currently structurally guaranteed true for any row
  that could exist at all (`story_revision_media_alt_text_required`, Prompt 3, already makes the
  failing case unrepresentable), kept anyway as a real guard against future constraint drift.
- `supabase/migrations/20260806090100_add_sha256_to_story_preview_media.sql` — `create or replace`
  (not `DROP`+`CREATE`; the `RETURNS TABLE` shape is unchanged, only the media `jsonb` gains a key)
  on `get_story_preview()`, adding `'sha256'` to each media object. Diffed against the live body via
  `execute_sql` (`pg_get_functiondef`) immediately before writing this migration, confirming it
  matched the last migration that had touched the function (`20260804092200`) exactly — the same
  "reconstruct from the live body, not a stale copy" discipline this codebase has needed more than
  once. sha256 is a hash of the already-processed, already-metadata-stripped derivative, never a
  storage path — safe to expose to the story's own owner/editor, which is who this function already
  authorizes.

Both applied via the Supabase MCP `apply_migration` tool; `get_advisors` reviewed afterward — only
the same, already-established `rls_enabled_no_policy` (on the new table) and
`authenticated_security_definer_function_executable` (on the two new functions) classes every other
`SECURITY DEFINER` function in this codebase already produces, nothing new. `types/database.ts`
regenerated via the MCP `generate_typescript_types` tool.

### Content readiness dashboard (`/readiness`)

A new, third staff route group — `app/(readiness)/readiness/` — reachable by **editor, moderator,
or admin**, not scoped to only one existing workspace, since readiness spans both editorial prep
and moderation state. `proxy.ts` gained `STAFF_READINESS_PATH`, mirroring
`STAFF_EDITORIAL_PATH`/`STAFF_MODERATION_PATH` exactly (same flat 404 for signed-out and
wrong-role); the layout's own role check is the defense-in-depth backstop, same split as every
other staff route group. `page.tsx` renders the operational-metrics summary
(`get_operational_metrics()`) above a filterable (source/lifecycle-status), paginated queue
(`get_content_readiness_queue()`) — each story shown as a checklist of ✓/○ items, never framed as
legal advice. A published story additionally shows a `<details>` disclosure
(`verify-form.tsx`, client) to record a launch verification (`record_story_launch_verification()`)
— desktop/mobile checkboxes + an optional note, purely observational. `editorial-nav.tsx` and
`moderation-nav.tsx` both gained a "Readiness" link for discoverability.

### Advisory content-quality checks

`lib/story/content-quality-checks.ts` — pure, no DB/network dependency, exporting
`runContentQualityChecks()`. Checks: thin body (word-count heuristic), unclear dates, missing
region/work type, absolute visa/employment claims ("guaranteed"), a specific street address or
live-location statement, potentially identifying details (email/phone/passport-ID-shaped strings),
employer accusations, excessive promotional links, images missing alt text, images with unresolved
rights. **Deliberately advisory-only, per the brief's own instruction** ("automated checks may flag
content but must not automatically decide publication") — nothing here blocks a save, a submission,
or an approval; it exists to prompt a human reviewer to look closer. Small, conservative regex word
lists — false positives are expected and fine (advisory), false negatives are far more likely given
the narrow lists; not wired into a page yet in this pass (a future prompt can surface these as
badges on the editorial/moderation review pages without touching this pure module).

### Duplicate-image warning

`components/story/image-upload-manager.tsx` now computes a same-story `sha256` collision check
(from the `sha256` field `get_story_preview()`/`getStoryPreview()` now returns per media item —
`lib/story/contributor-queries.ts#RevisionMediaItem` gained the field) and shows a small amber
"Possible duplicate" note under any image whose hash matches another already-attached image in the
same story. Advisory only — an editor may legitimately want the same photo attached twice (e.g. a
differently-cropped version later reuses the same original bytes before cropping).

### "What's public" summary

`components/story/whats-public-summary.tsx` — a plain-language, human-readable list of exactly what
a reader will see if this story is approved (attribution text + type, title/excerpt/body, the trip
metadata fields, image count and caption count), shown above the contributor's own approve/submit
panel on the private preview page (`app/(contributor)/stories/[id]/preview/page.tsx`). Deliberately
reads only from `get_story_preview()`'s existing return shape — never queries
`story_revision_editor_notes`/`moderation_action_notes`/`story_publication_consent_notes`, so
internal editorial/moderation notes are structurally unreachable from this component, not merely
omitted by convention.

### A real bug found and fixed via live e2e testing: the confirmation that vanishes

Building `tests/e2e/founding-story-workflow.spec.ts` (below) reproduced, live, the exact bug class Prompt
6 Stage 3 already found and fixed twice (`review-controls.tsx`, `resolve-form.tsx`): a Server
Component page conditionally renders `{someServerComputedBoolean && <ClientPanel/>}`; the panel's
own successful Server Action call triggers `revalidatePath()`, which flips that boolean on the very
next render (because the mutation it just performed changed the underlying state); React then
unmounts the whole panel — discarding whatever success/error message it was about to show — before
a human (or Playwright) can ever observe it. Concretely: `preview/page.tsx`'s
`isAwaitingThisContributorsApproval` flips `false` the instant the contributor's own "Approve &
submit for moderation" click succeeds (the story's `lifecycle_status` moves off
`awaiting_contributor_approval`), unmounting `ContributorReviewPanel` — and its confirmation message
— immediately. The self-service `canSubmitOwnConsent`/`SubmitConsentPanel` pairing has the identical
structural flaw.

Fixed with a new, narrow, reusable primitive, `components/sticky-visible.tsx#StickyVisible`: a
client component whose mount decision is taken once, from the initial `show` prop, via
`useState(show)`, and never re-derived from later prop changes — so a later server re-render that
would have unmounted the panel instead leaves it (and whatever it's currently showing) alone.
`preview/page.tsx`'s three previously-inline `{cond && <div>...}` blocks (the "what's public"
summary, `ContributorReviewPanel`, `SubmitConsentPanel`) are now all wrapped in
`<StickyVisible show={cond}>`. Confirmed live: `tests/e2e/founding-story-workflow.spec.ts` failed with
this exact symptom (the confirmation `getByRole("status")` never appearing) before the fix, and
passes after it — the full 37-spec Playwright suite was re-run afterward with zero regressions.

### No bulk publication

> **Reversed for the moderation queue on 2026-11-25 (owner decision).** A moderator can select
> several stories and publish them at once. The client sends revision ids in requests of 4; the
> Server Action (`app/(moderation)/moderation/stories/actions.ts`) publishes them one at a time
> through `lib/story/approve-revision.ts` — the same function the single Approve button uses — after
> `lib/story/bulk-approve.ts` has checked each one. There is still no bulk RPC: every story keeps its
> own consent check, publication attempt and moderation record. `no-bulk-publication.test.ts` now
> pins that boundary. The paragraph below is the original rule, kept for history.

Per the brief's own explicit constraint, no bulk-publish/bulk-approve/bulk-moderate function or UI
was built — every story is still reviewed individually. `lib/story/no-bulk-publication.test.ts` is
a structural regression test (not a UI assertion): it fails the moment any bulk-shaped
publish/approve/moderate function name appears anywhere in `lib/story/` or the generated Supabase
RPC surface (`types/database.ts`), regardless of whether it's ever wired into a page. The two
scoped bulk-metadata-operation and staff-directory-picker ideas the brief floated as optional were
deliberately not built this pass (out of scope, not silently dropped — see
docs/implementation-status.md "Prompt 7 detail").

### Documentation

`docs/founding-catalogue-runbook.md` (the 12-step process, referencing `/readiness` throughout
rather than duplicating its checklist), `docs/content-inventory-template.md` (a tracking template,
explicitly instructed to live outside this repository — it will hold real contributor references),
`docs/launch-content-checklist.md` (a final per-story and per-batch gate before calling a launch
"done"). None of these three files are legal advice — each says so explicitly.

### Tests

`lib/story/content-quality-checks.test.ts` (13 cases, one per heuristic plus a clean-story
baseline), `components/story/whats-public-summary.test.tsx` (4 cases), `lib/validation/readiness.test.ts`
(search-param parser + the launch-verification Zod schema), `lib/story/no-bulk-publication.test.ts`
(the structural regression test above). `tests/e2e/founding-story-workflow.spec.ts` — the "critical
Playwright founding-story workflow" acceptance criterion: signs in as the fixed `editor`/`owner`/
`moderator` test accounts, drives the real UI through editor import → save → "Mark ready for
contributor review" → the linked contributor's own "Approve & submit for moderation" → moderator
"Approve and publish" → confirms the finished story appears correctly in `/readiness` with
consent/editorial-review both checked. **Run and passing live** (`--workers=1`, same shared-queue
reasoning as `tests/e2e/moderation.spec.ts`), including surfacing and proving the fix for the
"vanishing confirmation" bug above. `npm run test:rls` re-run afterward: still 69/69, unaffected
(this prompt's only SQL changes are additive/read-only). `npm run verify`: 212/212 unit tests (up
from 182), 33-route build (up from 32).

## Landing page rebuild — card-stack carousel, discovery sections, and manual theming

Full rebuild of the public home page (`app/(public)/page.tsx`) from a supplied design mockup
(`journiq_landing_page_card_stack.html`), going beyond the earlier scroll-snap carousel prompt
(`docs/landing-page-carousel-implementation-prompt.md`). Guardrail decisions made explicit up
front (design-brief anti-patterns, MVP non-goals): no hotlinked stock photography anywhere, no
newsletter (no backend for it), no hardcoded region names, no fabricated stats.

### Card-stack carousel

`components/home/featured-story-stack.tsx` (`"use client"`) replaces the previous scroll-snap
`FeaturedStoryCarousel`. Depth-layered cards (`data-active`, up to 4 visible depths) driven by
pointer-event drag with a throw-past-threshold/velocity animation, plus prev/next buttons, dots,
and arrow-key support. The composed transform (base depth position + live drag offset) is
expressed as CSS custom properties in `app/globals.css` (`.story-stack-card` and its
`is-dragging`/`is-throwing-left`/`is-throwing-right` variants) since Tailwind utilities can't
express that calc() directly; the throw variants use `!important` so they override the depth-based
base rule regardless of which depth a card's index recomputes to after the slide index changes.
`components/home/featured-story-slide.tsx` is the two-pane (cover photo + copy) card face —
presentational only, reuses `firstRegionLabel`/`stringList` (`lib/story/card-fields.ts`),
`getPublicImageUrl`, and `AttributionChip`, same "no photo" fallback and stretched-link pattern as
`StoryCard`.

### Discovery sections

- `components/home/story-filter-grid.tsx` — client-side chip filter over an already-fetched story
  batch; chip labels are whichever work-type/tag names actually appear in that batch (never
  hardcoded), so a chip never yields zero results.
- `components/home/region-explorer.tsx` — real `regions`/`destinations` (`listPublicRegions()`/
  `listPublicDestinations()`), restricted to regions that appear in the fetched story batch, each
  linking to `/stories?region=<id>` (the existing filter param `parseStorySearchParams` already
  handles). No photography, no fabricated counts.
- `components/home/destination-quiz.tsx` + `lib/story/region-match.ts` — a 4-question quiz whose
  answers carry trait signals (real `work_types`/`tags` names), scored against the fetched stories'
  own `regions`/`work_types`/`tags` by `matchRegion()` (pure function, unit-tested). No region name
  is hardcoded in the quiz; if nothing matches, it degrades to a plain "browse all stories" link
  rather than fabricating a result. `lib/story/card-fields.ts` gained `regionNames()` (every region
  name a story is tagged with, not just the first) to support both this and the region explorer.

### Manual theme toggle

`app/globals.css` moved from `@media (prefers-color-scheme: dark)`-only tokens to a
`data-theme="light"|"dark"` attribute model — `:root[data-theme="dark"]` outranks the plain
`:root` pseudo-class regardless of source order or the media query, so an explicit choice always
wins. `app/layout.tsx` sets `data-theme` via a blocking inline `<script>` in `<head>` (reads
`localStorage["journiq-theme"]`, falls back to `matchMedia`) before first paint, avoiding both a
flash of the wrong theme and a hydration mismatch. `components/theme-toggle.tsx` (`"use client"`)
toggles the attribute and persists the choice; wired into `components/site-header.tsx` (both the
desktop `<nav>` and the mobile-only control row) since it's a site-wide control, not homepage-only.

## Language (Simplified Chinese, phases 1–2 — 2026-09-14)

English is the default. A visitor switches with the header toggle beside the
theme toggle; the choice lives in the `NEXT_LOCALE` cookie, written by one
Zod-validated Server Action (`lib/i18n/set-locale-action.ts`) and read back by
`i18n/request.ts`, which validates it against `LOCALES` and falls back to
English for anything missing or unrecognised.

**No `/zh/` URL prefix, deliberately.** The stories themselves are contributor
writing and are never translated, so a second URL per story would give search
engines the same body under two addresses. That also means the language is not
in the URL, so a shared link opens in the reader's own language, not the
sharer's.

**The cost, and what pays for it.** Reading a cookie in the root layout makes
every route render per request, so `/`, `/stories/[id]`, `/contributors/[slug]`
(60s) and `/costs` (3600s) lost their `revalidate` exports. The DATA is
identical in both languages, so the same windows now sit on the reads
(`lib/story/public-queries.ts`'s `*Cached` readers, `unstable_cache`, tagged
`public-stories` / `public-contributors`). `lib/story/public-cache.ts`'s
existing invalidation helpers expire those tags with `{ expire: 0 }` alongside
their `revalidatePath()` calls, because a takedown must not be served stale.
`/stories` and `/contributors` were never cacheable (they await `searchParams`)
and deliberately keep calling the UNCACHED readers.

**What is translated, and what is not.** Every reader- and contributor-facing
screen is. Story text, titles, excerpts, contributor bios, tags and typed
destination labels are user data and are never touched. Staff areas
(moderation, editorial, admin, readiness) and the dev-only `/qa-index` route stay
English in this phase — staff can still flip the toggle, and the shared
components they borrow (`StatusBadge`, `StoryEditForm`, the confirm dialog)
follow it.

**Vocabulary tables.** The closed `regions` / `destinations` /
`expense_categories` vocabularies carry a nullable `name_zh_cn` column beside
`name` (20260914092322), and every public RPC emits BOTH names — prefixed
inside the jsonb payloads (`region_name` + `region_name_zh_cn`,
`destination_name` + `destination_name_zh_cn`) and plain on expense rows.
`contributor_public_facts()`'s `regions` is jsonb of `{name, name_zh_cn}`
objects for the same reason (20260914092352). `lib/i18n/vocab.ts` picks:
`vocabName(row, locale)`, `prefixedVocabName(entry, prefix, locale)`, and
`sortByLocalizedName(rows, locale)` — the last because the readers
`.order("name")` in SQL, which is English A-Z; zh-CN re-sorts with
`Intl.Collator`'s pinyin collation.

The RPCs take **no locale parameter**, deliberately: their output is identical
in either language, which is what lets `listPublishedStoriesCached` keep a
cache key with no locale in it. A locale-keyed cache would double the entries
and halve the hit rate on the most performance-sensitive public query for a
difference of one string per row.

A null `name_zh_cn` means "show the English name", never "translate it here".
That is how a CONTRIBUTOR-TYPED label arrives: `destination_name` is
`coalesce(dest.name, loc.custom_destination_label)` while the twin reads only
the curated table, so a typed place or expense label always has a null beside
it and renders exactly as its author wrote it. `tags` carry no translation at
all, and `work_types` is untranslated because it was retired as a taxonomy on
2026-08-16. A third language would be a second column and a re-run of this
pattern — deliberately preferred over an untyped locale map.

Phase 1's slug-keyed overlay in `i18n/messages/*.json` is gone, along with the
`vocab` namespace. The one surface that genuinely cannot use the database is
`components/home/destination-quiz.tsx`, which scores toward invented
destinations ("Queenstown Lakes", "Central Otago") that are not region rows;
it has its own `home.quiz.destinations` message keys.

**Messages.** `i18n/messages/en.json` and `i18n/messages/zh-CN.json`, namespaced by area.
`i18n/messages/messages.test.ts` holds them to identical key sets, identical ICU
arguments and no empty values, and fails on a zh-CN value left identical to its
English one unless it is on a short, commented allowlist (a brand name, two
numerals, a lowercase-ASCII example value). `i18n/global.d.ts` types every
`t()` key against `en.json`, so a typo fails `npm run typecheck`.

**Schemas carry keys, not prose.** `lib/validation/*` emit stable message keys
(`"auth.emailRequired"`), and `lib/validation/issue-messages.ts` turns them
into text at the trust boundary. `{min}`/`{max}` come from the Zod issue
itself, so the constant in the schema and the number in the sentence cannot
drift. Zod's own defaults and the staff-only schemas pass through untouched.
`lib/validation` stays free of React and next-intl.

**Modules that cannot call a hook take their text as a parameter**: the PDF
renderer (`buildStoryPdf({ labels, locale })`), the CodeMirror slash menu
(`slashCommands({ labels })`), the direct-to-Storage uploader and
`resolveSlices()`. Each has English defaults, so their tests are unchanged.

**Known gaps, all deliberate**: no `Accept-Language` sniffing (no cookie means
English); `app/global-error.tsx` stays English because it replaces the root
layout, so the provider is gone and the locale read is part of what it has to
survive failing; the home page and `/costs` marketing copy want a
native-speaker review before launch.

## Roadmap (corrected)

- **Prompt 4 — complete.** Editor/self-service authoring UI, image upload, storage buckets,
  contributor approval flow. Sub-phase 2 (storage, admin client, media pipeline, publication
  backend), Sub-phase 3 (self-service authoring/drafting/preview UI), Sub-phase 4 (editorial
  import, consent/approval UI — all migrations pushed and live-verified), and Sub-phase 5 (the
  cross-contributor UI-level access test, the per-row `notFound()`-as-200 fix it found, and this
  final docs pass) are all done — see "Media processing and publication pipeline", "Self-service
  authoring UI", "Editorial import + consent/approval UI", and the Playwright bullet in "Testing
  strategy" above.
- **Prompt 5 — complete.** Public discovery (browse/filter/search, story/contributor detail pages),
  SEO (metadata, canonical, JSON-LD, sitemap, robots), and reader reporting UI — see "Public
  discovery and SEO (Prompt 5)" above for the full account, including the contributor-table grant
  fix, the public per-row 404 fix, and the bare-identifier bug corrective migration.
- **Prompt 6 — complete, all 3 stages.** Stage 1 (backend/migrations), Stage 2 (queue/review UI +
  orchestration), and Stage 3 (reports-triage UI, moderation guidelines doc, recovery-hardening
  review) are all done. All 10 migrations (including Stage 2's slug/story_version on
  `get_story_for_moderator()` and `can_view_moderation_review()`) are pushed and live-verified
  (`test:rls` 69/69) — see "Editorial and moderation workspace backend (Prompt 6 Stage 1)",
  "Moderation/editorial workspace UI and orchestration (Prompt 6 Stage 2)", and "Reports triage and
  operational hardening (Prompt 6 Stage 3)" above.
- **Prompt 7 — complete.** Content readiness dashboard (`/readiness`), operational metrics,
  advisory content-quality checks, same-story duplicate-image warnings, an explicit "what's public"
  contributor summary, and three founding-catalogue runbook docs. 2 migrations pushed and
  live-verified (`test:rls` 69/69, unchanged). `tests/e2e/founding-story-workflow.spec.ts` run live,
  found and fixed a real "vanishing confirmation" bug (`components/sticky-visible.tsx`) — see
  "Content readiness, operational metrics, and launch tooling (Prompt 7)" above.

## Deployment assumptions

- No deployment or push is performed as part of this task.
- Target hosting is assumed to be Vercel (Next.js) + Supabase-hosted Postgres/Auth/Storage — still
  an assumption to confirm, see [docs/implementation-status.md](implementation-status.md).

## China: second country section (2026-10-14)

See [docs/implementation-status.md](implementation-status.md)'s "China: second country section"
entry for the full account (migration, RPC changes, verification status, follow-ups). Summary of the
structural pieces, for anyone orienting from this file:

**Schema.** A new `countries` lookup table (`supabase/migrations/20261014085842_countries.sql`), same
access shape as `regions`/`destinations`/`tags` — plain RLS, `active = true` readable by anyone, admin
writes. `regions.country_id` and `stories.country_id` are both `NOT NULL`, backfilled to New Zealand.
A story's selected regions are enforced (by a trigger, not just app code) to belong to the story's own
country — `story_revision_locations_validate_country()`, the same shape as the pre-existing
`story_revision_locations_validate_destination()` trigger.

**Public RPCs.** `list_published_stories()` and `get_published_story()` both take an additive,
optional `p_country_slug`; every public reader in `lib/story/public-queries.ts` passes it explicitly.
A cross-country slug resolves to no rows, identically to an unknown one.

**Routing.** New Zealand's public routes are unchanged and unprefixed. China's mirror them under
`/cn` (`app/(public)/cn/...`), inside the same `(public)` route group so they share the existing
static header/footer layout. The stories index and story detail pages are shared, country-
parameterized components (`app/(public)/_shared/`) rather than per-country copies; the landing page
is not shared (NZ's is a bespoke art-directed page; China's is a simpler, generic one built from the
same card/label components).

**Choosing a country (2026-11-16).** The reader's country is remembered on the device in the
`kakinotes-country` cookie (1 year, not httpOnly; a preference only, never used for access or
queries), written by `POST /country` (`app/country/route.ts`), which validates the slug and 303s to
that country's home. Both the first-visit picker and the switcher are plain forms posting there.
`/` reads the cookie: China redirects to `/cn`; no choice shows `components/country-picker.tsx`, a
full-screen modal over the real NZ home (still in the HTML for crawlers). The top bar's
`components/country-switcher.tsx` (in `SiteHeader` and `ContributorNav`) shows the current
country's emoji flag (`COUNTRY_FLAGS` in `lib/story/countries.ts`) and opens a sheet of countries.
"Current" is `countryForPath()`: a country's own page by its URL, otherwise (My Stories, the editor,
Account, sign-in) the remembered one; `lib/story/use-current-country.ts` reads it for the header,
tab bar and switcher. The old home-page NZ | China pill (`components/country-toggle.tsx`) is removed.

**Framing, not just data.** New Zealand stays Working Holiday Visa framed throughout, exactly as
before. China is framed as general first-person travel stories — a product decision
(docs/product-spec.md's MVP non-goal on multi-country WHV support is narrowly overridden for this one
case), not a technical default. Every country-varying string (site description, tagline, stories
intro, costs framing, about text, the "personal experience, not advice" label, the location-match
failure message) is read from a per-country `countryContent` i18n namespace or passed as a resolved
prop — never a hard-coded country name inside a shared component.

"Working Holiday" is a New Zealand term only and never appears on a China page — including the
Contributors intro/meta (`countryContent.<segment>.contributorsIntro` /
`contributorsMetaDescription`), China's Costs title (`countryContent.china.costsTitle`, also used by
the phone header via `COUNTRY_PAGE_TITLE_KEYS` in `lib/navigation/page-titles.ts`), and the default
meta description (`app/(public)/cn/layout.tsx` sets China's, so a `/cn` page without its own never
inherits the root NZ one).

**Contributors are per country too (2026-11-16).** `/contributors` and `/cn/contributors` (directory
and `[slug]` profile) render `app/(public)/_shared/contributors-index.tsx` /
`contributor-profile.tsx` with a `country`. `list_public_contributors()` and
`get_public_contributor()` take `p_country_slug`, and `contributor_public_facts()` takes
`p_country_id`, so a country's directory lists only contributors with a published story there, and
the story count, regions, years, tags and story list come from that country's stories alone; a
contributor with none there 404s. Null = every country (kept for backward compatibility only; every
app call site passes one). The journey map stays New Zealand only. The sitemap lists contributor
profiles per country; the story-page byline links into the story's own country.

## Installable web app (PWA) — 2026-10-30

Kakinotes can be added to an iPhone (or Android) home screen and launches full-screen, without an
App Store build, Capacitor or any native code. A member always, and a returning visitor who launches it at `start_url` `/`,
opens on the Stories tab, not the home page (`proxy.ts` + `lib/navigation/app-entry.ts`, see
`docs/home-page-entry-research.md`). Files:

- `app/manifest.ts` — the web app manifest (`/manifest.webmanifest`): name/short name "Kakinotes",
  `display: "standalone"`, `start_url`/`scope` `/`, colours from the light `--background` token, and
  192, 512 and maskable 512 icons. `proxy.ts`'s matcher does not cover it, so it is public.
- `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` and `app/apple-icon.png`
  (180×180, opaque — iOS handles transparency badly), plus `app/favicon.ico` — all **generated** by
  `scripts/generate-app-icons.mjs` (sharp) from the logo sketch `public/kakinotes-icon.png` (a hand
  writing in a spiral notebook, with mountains drawn on the page and no words), centred full-width
  on its paper colour `#fcf4e8`; the maskable one at 72% width for the safe zone. After changing the
  sketch, rerun that script and then `scripts/generate-splash-screens.mjs`.
- `app/layout.tsx` — `metadata.appleWebApp` (`capable`, title, `statusBarStyle: "default"`) and a
  `viewport` export: `viewportFit: "cover"` plus light/dark `themeColor`. Pinch-zoom stays enabled
  in browser tabs (the iOS form-field zoom is handled by the 16px input floor in `app/globals.css`).
  In the installed app only, whole-page pinch and double-tap zoom are off (2026-10-30, owner's
  request, so it feels like an app): `touch-action: pan-x pan-y` on `html` under
  `display-mode: standalone` plus `components/no-pinch-zoom.tsx` cancelling WebKit's
  `gesturestart`/`gesturechange`. Touch events are untouched, so the journey map's own two-finger
  zoom still works; iOS's system Zoom (Accessibility) remains for anyone who needs magnification.
- `components/bottom-tab-bar.tsx` — a fixed tab bar (Home, Stories, Contributors, and My Stories or
  Sign in) below the `md` breakpoint, rendered by the `(public)`, `(auth)` and `(contributor)`
  layouts beside their header. Client component only for `usePathname()` (active tab,
  `aria-current="page"`, `/cn` prefix) and a client-side session check, the same way `SiteHeader`
  does it, so public HTML stays identical for every visitor. It pads for
  `env(safe-area-inset-bottom)`, and a spacer after the footer keeps the last content clear of it.
  The headers pad for the top/left/right insets (`SiteHeader` and `ContributorNav`; the story
  editor's sticky step rail offsets by `76px + env(safe-area-inset-top)`).
  - **Contributor shell.** Signed in, the last tab is **My Stories** (`/my-stories`); it is active
    for `/my-stories*`, `/my-photos*`, `/account*`, `/notifications*`, `/stories/new*` and
    `/stories/<id>/edit|preview`. The public `/stories` list and `/stories/<slug>` reader pages keep
    the Stories tab. Signed out it stays "Sign in" → `/sign-in`. The bar is rendered per layout, so a
    switch between route groups remounts it (the pill does not slide across that boundary).
  - **Hiding.** The bar slides down (`data-hidden`, `inert`) on `/stories/new*` and
    `/stories/<id>/edit`, and while a text input / textarea / select / contenteditable has focus
    (document `focusin` / `focusout`), so it never floats above the iOS keyboard. The spacer is not
    rendered while hidden.
  - **Behaviour.** An accent pill slides between tabs; tapping the active tab at its root scrolls
    to the top (instead of re-navigating; deeper in the tab it navigates to the tab root). Tab links
    pass the `tab` view-transition type.
- **Launch splash (2026-10-30).** Two halves, so there is never a blank screen:
  - `public/splash/*.png` — iOS launch images (`apple-touch-startup-image`), one per iPhone portrait
    size in light and dark: the app's `--background` with the icon as a 120pt rounded tile in the
    exact centre. **Generated** by `scripts/generate-splash-screens.mjs` (sharp) from
    `public/icons/icon-512.png` and the device list in `lib/pwa/splash-devices.json`; rerun it after
    changing the icon, colours or devices. `lib/pwa/splash-screens.ts` turns the same list into
    `metadata.appleWebApp.startupImage` (exact `device-width`/`device-height`/pixel-ratio/
    `prefers-color-scheme` media queries), and its test fails if an image is missing.
  - `components/app-splash.tsx` — in the root layout's server HTML, so it is up from the first paint;
    looks identical to the launch image plus a loading bar that only appears after 350ms. It fades
    once React has hydrated (at least 400ms after launch). CSS shows it only under
    `@media (display-mode: standalone)` — never in a browser tab — and a 10s CSS fail-safe hides it
    even if no script runs. The root layout never re-renders on navigation, so it shows on launch
    only. Nothing cached (the offline screen below caches only its own page).
- **Offline screen (2026-11-28).** When a page can't load — the phone has no internet, or the host
  Mac / Cloudflare Tunnel is down (Cloudflare answers 502 or 530/1033) — the reader sees a "Kakinotes
  is offline" screen with a **Refresh** button instead of the browser's or Cloudflare's error page.
  This reverses the earlier "no service worker at all" decision, narrowly:
  - `public/sw.js` — the only service worker. It stores **one** file, `public/offline.html`, in the
    cache `kakinotes-offline-<VERSION>`, and answers only GET page loads (`mode: "navigate"`): on a
    network error or a 502–504 / 520–530 it returns the stored page; everything else (200, 404, the
    app's own 500, redirects) passes through untouched. Data requests, `/media`, images, uploads and
    POSTs are never intercepted, and nothing is ever written to a cache after install — so no draft,
    private or revoked content can linger on a device (Engineering Rules 12–14). Uses navigation
    preload, so it adds no delay to page loads. **Bump `VERSION` when `sw.js` or `offline.html`
    changes**; the new worker deletes older `kakinotes-*` caches.
  - `public/offline.html` — fully self-contained (inline CSS, script, and the app icon as an inline
    WebP — a separate icon request would fail offline). Follows the saved/system theme
    (`journiq-theme`) and the `NEXT_LOCALE` cookie (English / Chinese). **Refresh** reloads the
    address-bar URL, which is still the page the reader asked for; it also retries by itself on the
    browser's `online` event.
  - `components/service-worker-register.tsx` — in the root layout; registers `/sw.js` after `load`.
  - `next.config.ts` `headers()` — `/sw.js` and `/offline.html` are `no-cache, no-store` so neither
    the browser nor Cloudflare holds an old copy (Cloudflare caches `.js` by default).
  - A phone only has the offline page after it has opened the site once with this version live.
  - Tests: `lib/pwa/service-worker.test.ts` runs the real `sw.js` in a fake worker scope.
- **Pull to refresh (2026-10-30).** `components/pull-to-refresh.tsx`, inside the root layout's
  `NextIntlClientProvider` (it has translated text — outside it the whole page crashes). Home-screen
  app only (`display-mode: standalone` / `navigator.standalone`; Safari tabs have their own). At
  `scrollY` 0 a one-finger drag down shows a round icon under the top bar that follows the finger
  at half speed and turns; released past 72px it spins and the page does a **full reload**
  (`location.reload()`, 150ms after release so the spinner paints; gives up spinning after 10s).
  It was `router.refresh()` at first, but that changed nothing visible when nothing had changed,
  and pages that copy server data into state on first render (story folders, a journey's page)
  ignored it. The launch splash is skipped on a reload: the head script
  (`lib/theme-init-script.ts`) sets `data-splash="skip"` on `<html>` when the navigation type is
  `reload`, before first paint; a cold launch is a `navigate`. Passive listeners only. Never
  starts in a `<dialog>`, the journey map (`svg[role=group]`), a carousel, a text field,
  `[data-no-pull]`, a scrolled inner box or while a scroll lock is on. Since 2026-11-15 iOS's own
  rubber-band bounce is left on in standalone too (it was `overscroll-behavior-y: none`), so pages
  bounce at the top and bottom like a native app and a pull bounces the page under the indicator.
- `components/touch-active.tsx` — rendered once by `app/layout.tsx`: one passive no-op `touchstart`
  listener on `document`, which is what makes iOS apply `:active` (the `.press` feedback in
  `app/globals.css`) to non-link elements. `globals.css` also sets `touch-action: manipulation` on
  controls and `scroll-padding-top: calc(76px + env(safe-area-inset-top))` on `html`.
- `components/page-transition.tsx` — route transitions with React `<ViewTransition>` (no config; the
  App Router already ships the canary React). Wrapped around `{children}` in each layout's `<main>`
  and keyed by pathname; the enter class comes from URL depth (deeper = slide in from the right,
  shallower = from the left, same depth = rise), or from the `tab` / `nav-forward` / `nav-back`
  transition type when a link passes one. `app/globals.css` holds the `.vt-*` pseudo-element rules,
  hides the stale root snapshot, and names the header and tab bar only while a transition runs
  (`:root:active-view-transition`) so they stay put above the sliding page. Reduced motion: 120ms
  fade. No support: pages swap. The `loading.tsx` boundaries are unchanged.

**Why there is no service worker.** A service worker would cache pages and images for offline use,
and a cache can keep serving draft, private, rejected or archived content — or an image whose owner
has revoked access — after the server stopped allowing it (Engineering Rules 12–13). iOS installs a
manifest-only site to the home screen without one, so nothing is lost. Do not add one without a
design that provably never caches non-public responses.

**Authentication in the installed app.** iOS keeps a home-screen web app's cookies and storage
separate from Safari's, so a visitor signs in again inside the installed app. Auth and the
staff/contributor guards are unchanged.

**Phone bottom sheets.** `components/ui/bottom-sheet.tsx` is the one sheet for phones: a native
`<dialog>` (`showModal()`, same focus-return/Esc mechanics as `confirm-dialog.tsx`) that slides up
via `starting:` + `transition-discrete`, dismisses on backdrop tap, Esc, its close button or a
downward drag/flick on the handle, locks background scroll and pads for the home indicator. Callers
pick sheet or dropdown with `components/ui/use-is-phone.ts` (below 48rem), so exactly one copy of a
menu or form is ever in the DOM — two would double landmarks and form fields. Used by the signed-out
menu (`mobile-nav-toggle.tsx`), the avatar menu and the `/stories` filters (the filter form stays a
plain GET form; Apply/Clear sit in the sheet footer).

**Tap-target pattern.** Grow the hit area, not the visual: a ≥44px box or a `::before` hit-slop
around an unchanged dot/icon (story steps, My Stories row actions, journey-map pins via `HIT_R`),
`.press` on anything tappable, and an `:active` tint on cards and rows.

**My Stories toolbar.** On phones the page header is a title bar (title + the one labelled
action, New Story) and a single non-scrolling icon toolbar; secondary actions never scroll sideways.
Filters there open the shared `BottomSheet` with wrapped chips (`FilterRow`'s `wrap` prop); the
inline chip rows render from `sm` up only, so exactly one set is exposed per width.

**Page titles in the phone header.** `components/header-brand.tsx` (logo + wordmark) is shared by
`SiteHeader` and `ContributorNav`. Below `md`, on a path listed in `lib/navigation/page-titles.ts`
(country prefix ignored), it shows that page's title instead of the wordmark (aria-hidden; the
wordmark goes `sr-only` so the logo link keeps its name). The map holds the same message key the
page's `<h1>` renders, and that `<h1>` must carry `max-md:sr-only`. `PlaceholderPage` hides its
heading on phones for this reason, so every caller of it must be in the map.

**Device-frame preview (dev only).** `/dev/iphone-17` (`app/dev/iphone-17/route.ts`) serves
`.claude/device-preview/iphone-17.html` — an iPhone 17 frame (402×874pt screen, Dynamic Island,
status bar, side buttons, home indicator) with the live site in a same-origin iframe, e.g.
`/dev/iphone-17?src=/stories&theme=dark`. It returns 404 unless `NODE_ENV` is `development`. A
desktop browser reports `env(safe-area-inset-*)` as 0 and `env()` cannot be redefined, so by default
("Insets: simulated", `&insets=sim`) the app fills the whole screen and the frame clones every
same-origin CSS rule that uses `env(safe-area-inset-*)` into one unlayered override sheet with the
iPhone 17 portrait values (top 62px, bottom 34px, sides 0) — re-run whenever a new CSS chunk loads.
That exercises the app's own safe-area padding the way the installed app does. "Insets: reserved"
(`&insets=reserved`) instead keeps the app between a 62pt status bar and a 34pt home strip. WebKit
specifics (real inset values per orientation, Safari's own swipe-back) still need a real iPhone.

## Settings and personal accent (2026-11-17)

`/settings` (`app/(public)/settings/`) is a public route: appearance, accent colour and language
are device preferences, not account data, so it works signed out and nothing is written to the
database. Theme and accent live in localStorage (`journiq-theme`, `kakinotes-accent`; helpers in
`lib/theme/preferences.ts`), and `lib/theme-init-script.ts` applies both before first paint,
validating the stored accent strictly and ignoring anything malformed. `lib/theme/accent.ts` derives
the palette (hue kept, lightness moved to fixed contrast targets) and `app/globals.css` reads it
through `--user-accent-light` / `--user-accent-dark`, falling back to Kingfisher. Language still goes
through the existing locale server action. Display only; no authorization depends on it.
