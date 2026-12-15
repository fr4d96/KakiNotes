# Changelog

## [5.0.0](https://github.com/fr4d96/KakiNotes/compare/v4.19.0...v5.0.0) (2026-12-15)


### Stories from more than one country, side by side

#### Choosing a country

- **New story asks which country it's about.** A Country dropdown sits above the title in the New story pop-up. It starts on the country you came from (or the one in the top bar), and the example title changes to match: Guangzhou for China, Penang for Malaysia.

#### My Stories

- **All your stories in one place, whatever the country.** My Stories no longer shows only the country picked in the top bar, so you don't have to switch countries and come back.
- **A country filter when you need it.** Once you've written about two or more countries, a small "🌏 All countries" control appears next to the story count. Pick a country to see just those stories; the status chips, search and filters follow it, and New story starts in that country.
- **Each story shows its flag** when you have more than one country, so you can tell them apart at a glance.
- **Search is a button now on phones.** Tap the magnifying glass in the toolbar and the search box opens at the top of the screen, where the keyboard can't cover it. The button turns solid while a search is on.

#### Trips

- **Every country's trips, with the same country filter** as My Stories.
- **Trips keep to one country.** When you add stories to a trip, you're only offered stories from the main story's country.

#### Stories tab

- **Switch country right from the list.** A country dropdown under Search and Filters opens that country's stories. Region and tag filters reset, because they're different in each country.

#### Fixes

- **The bottom bar no longer goes missing** after you choose from a dropdown, including when you pick the option that was already selected.


### Features

* **stories:** choose the country per story and filter every tab by it ([b85d3aa](https://github.com/fr4d96/KakiNotes/commit/b85d3aa27e1caec12c500d198b132f314001c633))

## [4.19.0](https://github.com/fr4d96/KakiNotes/compare/v4.18.4...v4.19.0) (2026-12-15)


### A tidier My Stories, a quicker way to start a story, and search that stays out of the way

#### Starting a story

- **New story opens a small pop-up** instead of a whole new page. Type a title and press **Start writing** to open the editor; close the pop-up and you're right where you were. It works from every New story button: the + in the tab bar, My Stories, the menu under your picture and the desktop menu.
- The line "Give it a working title to start…" is gone, so the pop-up is just the title and the button.

#### My Stories

- **One list instead of folding sections.** The Drafts, Published and Not published headings are gone. Your stories show in one list, most recently updated first, and the chips at the top (All · Drafts · Published · …) filter it.
- **Every status has its own colour,** so you can tell stories apart at a glance: amber for drafts (yours to finish), violet for in review, green for published, plum for private, red for not approved and grey for archived. The colours stay the same whatever accent colour you choose.
- **The views box at the top is gone.** "Views across all your stories" no longer takes up space above your list. Pro accounts still see the views on each story.
- **The status chips line up** with the search box and toolbar instead of starting at the very edge of the screen.

#### Stories tab

- **Search is a button now on phones.** Tap the magnifying glass beside Filters and the search box opens at the top of the screen, where the keyboard can't cover it. Results update as you type. While a search is on, the button shows your words, so you always know the list is filtered.
- The Filters chips and the place tiles on Home also line up with the page edge now.

#### Trips

- The "Your trips" heading is gone; the tab is already called Trips.


### Features

* **my-stories:** one list filtered by the status chips ([aad74ed](https://github.com/fr4d96/KakiNotes/commit/aad74ed2c8aaf434da63f301e9d8d25f2df09468))
* **stories:** open New story as a pop-up ([c5bb87e](https://github.com/fr4d96/KakiNotes/commit/c5bb87eb1b34e56739ccbd0e444d68f2aec38762))
* **stories:** search in a pop-up on phones; drop "Your trips" heading ([33213d3](https://github.com/fr4d96/KakiNotes/commit/33213d35d0761a62316fda35c51ea5ea83147aac))
* **ui:** give each story status its own badge colour ([fb192d1](https://github.com/fr4d96/KakiNotes/commit/fb192d1e90b041d57c4d6d63b60f584dcc25ae27))


### Bug Fixes

* **my-stories:** drop the view-stats box at the top ([f9eb311](https://github.com/fr4d96/KakiNotes/commit/f9eb311e301ba9e661d21fa94bde924afb55ab7e))
* **stories:** drop the intro line from New story ([6446f5b](https://github.com/fr4d96/KakiNotes/commit/6446f5bd2d2510296829ca5560f45da36dcee169))
* **ui:** line up edge-to-edge chip rows with the page margin ([fe99e62](https://github.com/fr4d96/KakiNotes/commit/fe99e624c9f29d671b02bf7d8937f275e26ee6eb))

## [4.18.4](https://github.com/fr4d96/KakiNotes/compare/v4.18.3...v4.18.4) (2026-12-14)


### Stories go live as soon as you publish them

#### For contributors

- **No more waiting for approval.** When you choose "Everyone" and press Publish, your story is live straight away. The button now says "Publish" instead of "Submit for review".
- **Edits go live straight away too.** Publishing a change to a story that's already up replaces the public version right away.
- **Stories prepared by an editor** go live as soon as you approve them, or as soon as the editor records your permission.
- **If a moderator takes your story down,** you get a notification with their reason. The story goes back to My Stories, where you can fix it and publish it again.
- The same checks still apply before anything goes live: your permission to publish, some written text, and photos with their location and camera details removed.

#### For moderators

- **You review after publishing, not before.** Every new story or edit sends you a "New story published — review it" notification and appears in the new **Published** section.
- **Two choices for each one:** "Looks fine — keep it", or "Take down…" with a reason the contributor will see.
- The old review list is now called **Queue**. It only fills up in the rare case that a story couldn't publish automatically, and you can still publish those by hand.

#### Wording

- The About page, Terms, Community Guidelines and the publishing screens now describe the new process, in English and Chinese.



### Features

* **moderation:** publish stories on submit, review afterwards ([0a3c75e](https://github.com/fr4d96/KakiNotes/commit/0a3c75e8b5d278f7cd129b3e7ac4109f05fa708b))


### Miscellaneous Chores

* release 4.18.4 ([da81b9e](https://github.com/fr4d96/KakiNotes/commit/da81b9e76ced5453dad7d7888062fe0ed65554f0))

## [4.18.3](https://github.com/fr4d96/KakiNotes/compare/v4.18.2...v4.18.3) (2026-12-14)


### Free and Pro plans, upload sounds, and faster photo uploads

#### Free and Pro plans

- **Every account now has a plan.** The free plan includes up to 20 stories, up to 12 images per story, and the total number of views across your stories.
- **Pro removes the limits.** Pro accounts have unlimited stories and images, and can see views for each story, with a small chart of the last 30 days. Pro contributors get a Pro badge on their stories and profile.
- **Pro isn't for sale yet.** For now an admin grants it from the user's page in Admin. Settings has a new "Your plan" section that shows your plan and how many stories you've used.
- **Nothing is ever deleted when a plan ends.** Stories and photos over the limit stay where they are; only new ones are blocked. Editors, moderators and admins have no limits.

#### Photos and publishing

- **Photo uploads are much faster.** Your phone now shrinks each photo to the size the site actually shows before sending it, so a few-MB photo goes up as well under 1 MB. Photos look the same as before. If a photo can't be shrunk, the original uploads as it always did.
- **A chime when your photos are in.** When every photo you picked has been added, you hear a short, soft sound. There's no chime if one of them didn't make it, because its own message explains what went wrong.
- **A sound when a story goes live.** Moderators hear a short sound when they publish a story, one at a time or in bulk.
- On iPhone, the sounds follow the silent switch.

#### My Stories

- **Deleting a story feels instant.** The story disappears from the list as soon as you confirm, instead of the dialog spinning while the page reloads. If the delete fails, the story comes back with a message.


### Features

* free and pro plans, upload and publish sounds, smaller photo uploads ([c649f9c](https://github.com/fr4d96/KakiNotes/commit/c649f9c0b8e6bf51fd3c3b8134c25d258c5ebcaf))


### Bug Fixes

* **my-stories:** make deleting a story feel instant ([29812d2](https://github.com/fr4d96/KakiNotes/commit/29812d201099bba8ca31136c86981b5bdea7332c))


### Miscellaneous Chores

* release 4.18.3 ([bd1cbc6](https://github.com/fr4d96/KakiNotes/commit/bd1cbc60c82cbb5da7ef6600133f5a2d0ade681d))

## [4.18.2](https://github.com/fr4d96/KakiNotes/compare/v4.18.1...v4.18.2) (2026-12-14)


### Trips as a timeline, and a fresh profile page

#### Trips

- **Trips is now a timeline.** Each trip shows its stories in the order they happened, with their dates, places and a small photo, and the whole trip's dates and length at the top.
- **A long list of trips stays short.** Only one trip is open at a time (the newest to start with); the others are compact rows you tap to open. Year buttons (All, 2026, 2025, …) let you show one year at a time, and search still looks through every year.
- **Trip photos load much faster.** Covers are now fetched together in one go and downloaded at a small, card-sized version instead of the full photo. Story covers in My Stories load faster too.
- **The journey map is gone.** Trips no longer has a map for pinning stories; old journey links now open Trips instead.

#### Contributor profiles

- **A fresh profile page.** A photo banner from your own stories, your avatar, name and bio, and a short row of stats (stories, places, years). Your newest story leads as a big card, with the rest below.
- **No more wall of tags.** A profile shows its 6 most-used topics and 4 most-used places; the rest sit behind a "+N" button.
- **Gentle animations** as the page opens and as you scroll. They switch off if your phone's Reduce Motion setting is on.
- The Journey tab on a profile uses the same new header.

#### Look and feel

- The page title in the top bar (for example "Trips") and the Kakinotes wordmark now use the app's rounded Fredoka font, like the rest of the headings.


### Features

* **profile:** give the Journey tab the same hero as the profile ([bde56bd](https://github.com/fr4d96/KakiNotes/commit/bde56bda93e467c5c741962e1c0721c52482c37b))
* **profile:** redesign the contributor profile and cap its tags ([8b3bb8b](https://github.com/fr4d96/KakiNotes/commit/8b3bb8b347aecf23386dc6eecd0615b305f64011))
* **trips:** show trips as a timeline, load their photos fast, drop the journey map ([193bc83](https://github.com/fr4d96/KakiNotes/commit/193bc83b4b32efd75e5a6a670c76431091ef0eed))


### Bug Fixes

* **header:** render the phone bar page title in Fredoka ([2b47d61](https://github.com/fr4d96/KakiNotes/commit/2b47d61a1ffc0bc0c21e74cc2361fa5326d0e04c))
* **header:** set the Kakinotes wordmark in Fredoka ([cc2cdce](https://github.com/fr4d96/KakiNotes/commit/cc2cdce6c62ee81baed0938a714a37d281d9e8b3))

## [4.18.1](https://github.com/fr4d96/KakiNotes/compare/v4.18.0...v4.18.1) (2026-12-13)


### Delete your drafts, no waiting

#### For contributors

- **Delete any story that was never published.** Drafts that a moderator sent back or turned down can now be deleted from My Stories, just like a brand-new draft. Before, those were stuck in your list for good. Delete is instant and doesn't need anyone's approval, because nobody but you ever saw the story. It removes the story, its photos and its review history for good, and it can't be undone.
- **Discard changes to a published story.** If you started editing a published story and changed your mind, open its menu and choose **Discard draft**. Your unsent changes are thrown away and the published story stays exactly as readers see it now.
- **Stories waiting for review can't be deleted mid-review.** To delete one, reopen it for editing first, then delete it. Taking down a published story still goes through the team, as before.


### Features

* **stories:** let contributors delete drafts without a moderator ([bf8191f](https://github.com/fr4d96/KakiNotes/commit/bf8191fd4ec1fc64d3c06a82f70027d07f4daea5))


### Miscellaneous Chores

* release 4.18.1 ([8362207](https://github.com/fr4d96/KakiNotes/commit/8362207c1f3e30bd6526c3d0fcd6a12fee4a53e7))

## [4.18.0](https://github.com/fr4d96/KakiNotes/compare/v4.17.0...v4.18.0) (2026-12-12)


### A friendlier look, and sheets that bounce

#### For readers

- **Rounder, friendlier headings and buttons.** Titles, buttons, menus and tab labels now use a soft, rounded typeface, the same family style as KakiMizu and KakiBudget. Stories themselves keep the same easy-to-read text, so long reads feel just as comfortable as before.
- **Same colours you know.** The warm grey (light) and warm charcoal (dark) backgrounds and the blue buttons are unchanged, in both themes.
- **Softer corners.** Cards and panels have rounder corners, and the main buttons are always full pill shapes.
- **Sheets that feel alive.** Pop-up panels like Filters, the menu, Share and the country picker now spring up with a little bounce. You can close one by pulling it down from anywhere inside it, not just the small handle at the top. Scrolling inside a panel still works as normal, and a short, slow pull lets it settle back.


### Features

* **design:** KakiMizu feel on the Photo-first colours ([babaf4d](https://github.com/fr4d96/KakiNotes/commit/babaf4d568fb0ca5d4531acd7b529f9e02f4fe79))

## [4.17.0](https://github.com/fr4d96/KakiNotes/compare/v4.16.0...v4.17.0) (2026-12-08)


### Photo loading animation, and faster updates

#### For readers

- **A loading animation in the full-screen photo viewer.** When you open a photo that hasn't finished loading, the viewer now shows the gentle shimmer instead of an empty screen, then fades the photo in once it arrives.
- **The loading shimmer works everywhere again.** A styling mix-up had quietly hidden the shimmer on photos across the site, so loading photos just looked blank. It's back on every photo that's still on its way.

#### Behind the scenes

- **Updating the site is much lighter.** Each update used to make the home server download and unpack the whole app again, about 170 MB, which took around 5 minutes and could overheat it. The parts that rarely change are now kept separately, so most updates only fetch about 30 MB.
- **Updates run with the server slowed down a little**, so it stays cooler while installing, and it goes back to full speed straight after.



### Features

* **lightbox:** loading sheen in the photo viewer, and fix the photo sheen site-wide ([a3f2694](https://github.com/fr4d96/KakiNotes/commit/a3f2694c2cecb2986f2ffbc1413675dc562183f8))


### Performance Improvements

* **server-image:** cache node_modules in its own layer for faster installs ([1ca8de3](https://github.com/fr4d96/KakiNotes/commit/1ca8de3229fb2ec40f3eac4ce8bdb41e96a9e768))

## [4.16.0](https://github.com/fr4d96/KakiNotes/compare/v4.15.0...v4.16.0) (2026-12-08)


### Story photos load faster

#### For readers

- **Photos inside a story show up sooner.** Opening a story used to feel slower than the story list, because the list shows small versions of each photo while the story page waited for the full-size one. The story page now starts fetching its first photo straight away, alongside the page itself.
- **You see the picture right away.** While a full-size photo is still loading, the story shows the small version you just saw on the story card, softly blurred, then sharpens into the full photo once it arrives.
- **A loading animation while photos load.** Photos that are still on their way show the gentle shimmer used elsewhere in the app, now from the moment the page opens instead of a moment later.


### Features

* **story:** story-page photos load sooner and show a loading sheen ([a8e3f06](https://github.com/fr4d96/KakiNotes/commit/a8e3f065bed3f9bdbec0f4b634789ab55455a90a))

## [4.15.0](https://github.com/fr4d96/KakiNotes/compare/v4.14.5...v4.15.0) (2026-12-07)


### Photos load faster

#### For everyone

- **Photos come from Kakinotes' own server now.** Before, every photo in a story or on a story card was fetched from Google Drive each time someone looked at it, which could take up to 5 seconds. Now the server keeps its own copy of each published photo after the first view, so later views show up almost instantly.
- **Nothing changes about who can see what.** Only published photos are kept, and the server checks a photo is still published before every view, so an unpublished or removed photo stops showing straight away. Google Drive still holds the original, so nothing is lost if the server's copy goes.

#### Behind the scenes

- Kakinotes now runs on its own small home server (KakiHub-Server) instead of the owner's Mac.


### Features

* **media:** cache published photos on the server's disk ([8a2f643](https://github.com/fr4d96/KakiNotes/commit/8a2f643c5a98cac6fa9e4b2de724913d243064e6))

## [4.14.5](https://github.com/fr4d96/KakiNotes/compare/v4.14.4...v4.14.5) (2026-12-03)


### The right tabs as soon as the app opens

#### If you're signed in

- **No more "Sign in" flash.** Opening Kakinotes from your home screen used to show the signed-out tabs (Home, Contributors, Sign in) for a few seconds before your own tabs appeared. Your tabs (Stories, Trips, +, My Stories and Profile) now show straight away.


### Bug Fixes

* **nav:** signed-in members see their tab bar from the first paint ([43f4a7d](https://github.com/fr4d96/KakiNotes/commit/43f4a7d631b1c740216e57634b438d1f9030d1ca))

## [4.14.4](https://github.com/fr4d96/KakiNotes/compare/v4.14.3...v4.14.4) (2026-12-03)


### Back from a story takes you to the Stories list

#### For everyone

- **Back always goes to Stories.** Reading a story and pressing the back arrow at the top now always takes you to the Stories list, wherever you opened the story from (a contributor's page, the home page or another story).
- **Your place in the list is kept.** If you came from the Stories list, you land back exactly where you were, with the same scroll position, filters and sort.

On iPhone, swiping in from the left edge of the screen still goes back to the page you were on before.


### Bug Fixes

* **nav:** Back from a story always lands on the Stories list ([9ecd840](https://github.com/fr4d96/KakiNotes/commit/9ecd84042b98b5cec9ce17d6e122c47409fe8eff))

## [4.14.3](https://github.com/fr4d96/KakiNotes/compare/v4.14.2...v4.14.3) (2026-12-02)


### Story folders become Trips, the same sorting everywhere, and three fixes

#### If you're signed in

- **Folders are now called Trips, and they're easier to read.** The tab at the bottom says Trips (行程 in Chinese) and has a new route icon. Every trip is a card with its main story's cover and full title, then small covers of the stories inside it. Open a trip to see those stories as a numbered route, each with its full title and a × to take it out. Titles are never cut off any more.
- **Less clutter at the top.** One quiet line shows how many trips and stories you have, next to a "New trip" button. With more than 4 trips, a "Find a trip" box appears. Stories that aren't in a trip yet sit in their own strip, and one tap starts a new trip from any of them.
- **My Stories sorts like Stories.** Both lists now offer the same five sorts, in the same order: newest first, Title, Trip date, Trip year and Trip month. "Date created" is gone from My Stories. If you had picked it, you'll see the default order instead.

#### For everyone

- **Sort stories by when the trip happened.** The Stories tab can now also sort by Trip date and Trip month.
- **Pull to refresh shows its icon again.** In the home-screen app, pulling down from the top of a page moved the page but the round refresh icon stayed hidden. It shows again on every page.

#### For moderators

- **Signing out updates the bottom bar.** After signing out from moderation, the bar at the bottom kept showing the moderation tabs. It now switches to the normal bar straight away.
- **Notifications fit on a phone.** The notifications list could stick out past the right edge of the screen. On a phone it now sits neatly inside the screen.


### Features

* **my-stories:** same five sorts on Stories and My Stories; Folders becomes Trips ([826e6e1](https://github.com/fr4d96/KakiNotes/commit/826e6e13c028f195c916b1f5cf4a5d00ef4c18b6))


### Bug Fixes

* sign-out tab bar, notification panel on phones, pull-to-refresh icon ([ca4a635](https://github.com/fr4d96/KakiNotes/commit/ca4a635427447a6513ad1220abe5539aeab6729c))

## [4.14.2](https://github.com/fr4d96/KakiNotes/compare/v4.14.1...v4.14.2) (2026-12-01)


### Opening the app goes straight to the stories, a quick + for new stories, and smoother Back on iPhone

#### If you're signed in

- **Stories is your home now.** Opening Kakinotes takes you straight to the stories instead of the welcome page. The bar at the bottom starts with Stories, and tapping the Kakinotes logo brings you back there too. That's how apps like Instagram or Pinterest work once you're a member.
- **A blue + to start a story.** A round blue + button sits in the middle of the bottom bar, between Folders and My Stories. Tap it to start a new story. You give it a title first, so an accidental tap never leaves an empty draft.
- **The welcome page is still there if you want it.** On your You page, the "Kakinotes home page" button just above Sign out opens it.

#### If you're not signed in

- **Skip the welcome when you come back.** First-time visitors still see the welcome page and pick their country. After that, opening Kakinotes from your home screen, a bookmark or a link takes you straight to the stories. The Home tab is still there whenever you want the welcome page.

#### For everyone on iPhone

- **Back animates again.** In the home-screen app, going Back from a story used to just blink. Now the previous page slides back in. If you swipe back from the edge of the screen, iPhone's own slide plays once, with no second animation on top.
- **No more white flashes.** The last few places where a white screen could appear between pages are fixed, including right as the app opens and when you use dark mode. The bar at the very top of the screen now matches the theme you picked in Settings.


### Features

* **nav:** members open on Stories, a + button for new stories, Home from the You page ([9ce14c8](https://github.com/fr4d96/KakiNotes/commit/9ce14c838b9894cff8ebb32c53caf4b5fb5e4d1d))


### Bug Fixes

* **motion:** animate Back from a story and remove remaining white flashes ([c0c5b79](https://github.com/fr4d96/KakiNotes/commit/c0c5b79d03e2e6b132f0a24ad4ae3a58bce6c3ce))

## [4.14.1](https://github.com/fr4d96/KakiNotes/compare/v4.14.0...v4.14.1) (2026-12-01)


### Smoother page changes, and the right tab after going back

#### For everyone

- **No more white flash.** Moving between pages could briefly show an empty white (or dark) screen before the new page appeared, especially when a page took a moment to load. Now the new page always slides or fades in on top of the old one, so the screen is never empty. Opening a story slides it in from the side, the way iPhone apps do.
- **Loading looks like loading.** If a page takes a moment, you'll see grey placeholder shapes straight away instead of a blank screen.
- **The right tab stays lit.** If you opened a story and then pressed Back, the bar at the bottom could keep highlighting the tab you'd tapped before. It now always highlights the page you're actually on.


### Bug Fixes

* **motion:** no white flash between pages ([d38e737](https://github.com/fr4d96/KakiNotes/commit/d38e7372ad4ebdba404d43cec4a997b00df0d8bb))
* **nav:** light the right tab after going back ([403a0e7](https://github.com/fr4d96/KakiNotes/commit/403a0e7a4b778bd09f587c4dec25b7c8d49ce3d1))

## [4.14.0](https://github.com/fr4d96/KakiNotes/compare/v4.13.0...v4.14.0) (2026-12-01)


### A tidier home page, story sorting, and a much simpler story editor

#### For readers

- **Sort stories.** The Stories tab has a new sort button next to Filters. Sort by date published, title or trip year, newest or oldest first. Sorting works on the stories shown on the page you're looking at.
- **A cleaner Stories tab.** The intro paragraph at the top is gone, so the stories start higher up.
- **A simpler home page.** The search box has gone from the home page (search is still on the Stories tab). In list view, each story now shows its sub-title and tags, the same as on the Stories tab.
- **Browse by place, when you want it.** The list of places now appears only after you finish the "Not sure where to start?" quiz, right under your result.
- **Pull down to refresh, the iPhone way.** In the home-screen app, pulling down now moves the whole page with your finger, and the refresh icon appears in the gap at the top.
- **Smoother movement.** Stories glide in one after another, and sections fade in when they appear. If your phone has Reduce Motion turned on, this becomes a simple fade.
- **An easier country button.** The flag at the top now has a circle around it, like the bell, so it's clear you can tap it.

#### For contributors

- **Fewer steps.** Title and Trip are now one step, "Title & trip", so writing a story takes six steps instead of seven. Your trip dates sit under the title, marked Optional.
- **Know where you are.** The step bar shows the name of every step, ticks the ones you've filled in, and has a small progress bar and a count like "5 of 6 done".
- **More room to write.** The big heading on each step is gone (the step bar already says where you are). The "Ideas for what to write" light bulb now sits in the writing toolbar.
- **Back and Next always visible.** The Back and Next buttons now stay pinned to the bottom of the screen while you scroll.
- **Simpler Photos and Expenses.** Adding photos is now one slim button. Expenses lost its long explanations: type your total, then tap chips like "+ Flights" or "+ Your own" to break it down. The chart appears once you've added some numbers.
- **Paste a Google Maps link.** On the Places step, you can paste a link from Google Maps instead of typing the place, and KakiNotes works out the region and town for you. The link itself is never saved. Places you add show as small cards, and tag suggestions are now tap-to-add chips.
- **Note to editors has moved.** It's now on the Review page, just above the Submit button, and it saves as you type.
- **A tidier Review page.** "What will be public" is now a button you tap to open, and the private-preview message is a calm grey note instead of an orange box.


### Features

* **editor:** simpler story editor, Google Maps links for places ([1374331](https://github.com/fr4d96/KakiNotes/commit/13743315e05824d622f6d4c1298230de33b7ba93))
* **home:** tidy home and Stories tab, add story sorting ([011a2e0](https://github.com/fr4d96/KakiNotes/commit/011a2e0330d596cdc2de48018f8fb295c372984f))
* **pwa:** whole-page pull to refresh and smoother motion ([33a7116](https://github.com/fr4d96/KakiNotes/commit/33a71164e38dd5bc173f33876fcff4b8d44e6fec))

## [4.13.0](https://github.com/fr4d96/KakiNotes/compare/v4.12.0...v4.13.0) (2026-11-28)


### Search your own stories, and a friendly screen when KakiNotes is offline

#### For contributors

- **Search on My Stories.** There's now a search box at the top of My Stories. Start typing and your list narrows to the stories that match, as you type. It works together with the existing filters and tabs, so you can search only your drafts, for example. If nothing matches, you'll see a message and a quick way to clear the search.
- **In English and Chinese.** The search box and its messages follow your language setting.
- **Only your stories.** The search looks through the stories already on your My Stories page. It never shows anyone else's.

#### For everyone

- **A proper "offline" screen.** If KakiNotes can't be reached, because your phone has no internet or the site itself is down for a moment, you'll now see a "Kakinotes is offline" screen with a **Refresh** button instead of a grey error page. It follows your light or dark setting and your language.
- **It tries again by itself.** When your connection comes back, the screen reloads the page you were trying to open.
- **Nothing private is kept on your phone.** The only thing KakiNotes saves for this is the offline screen itself. Stories, photos and drafts are never stored on your device.
- **One visit to switch it on.** Your phone gets the offline screen the first time you open KakiNotes after this update. Before that, you'd still see the old error page.


### Features

* **my-stories:** keyword search over your own stories ([02d764c](https://github.com/fr4d96/KakiNotes/commit/02d764cb2bddabe2452f4dccdb6d2afe8d3f1115))
* **pwa:** show an offline screen when Kakinotes can't be reached ([8b89f87](https://github.com/fr4d96/KakiNotes/commit/8b89f87f9cb0de47b92fd902a68363b372915761))

## [4.12.0](https://github.com/fr4d96/KakiNotes/compare/v4.11.1...v4.12.0) (2026-11-28)


### Bug Lists: see every reported bug, and hand one to Claude to fix

#### For the site owner

- **A Bug Lists button.** It sits right under Report a bug, on your Profile page and on Settings. Tap it and enter the Bug Lists password to see every reported bug, newest first.
- **Fixed or not, at a glance.** Each bug shows a Fixed or Not fixed badge, its exact status, when it was reported, the page it was on, and what the person wrote.
- **Fix with Claude.** Every bug that isn't fixed has a Fix with Claude button. It opens Claude Code with the bug already written up as a task for the KakiNotes code. Nothing starts until you read it and press send.
- **Just for looking.** The list can't change anything. To mark a bug as fixed, use the Bug reports page in the admin area.

#### For everyone else

- **Your reports stay anonymous here.** Bug Lists never shows who sent a report or what phone or browser they used, even to someone with the password. It shows only what was written, which page it was on, and when.
- **Guessing is blocked.** After too many wrong passwords, from one connection or in total, Bug Lists stops answering for 15 minutes.


### Features

* **bugs:** password-protected Bug Lists with a Fix with Claude link ([9df905d](https://github.com/fr4d96/KakiNotes/commit/9df905d29637f42c4122605fd0be8c96244a731f))

## [4.11.1](https://github.com/fr4d96/KakiNotes/compare/v4.11.0...v4.11.1) (2026-11-28)


### "Report a bug" is now easy to find when you're signed in

#### For contributors

- **The Report a bug button is now on your Profile page.** In 4.11.0 the button was only on the Settings page. When you're signed in, the Profile tab on a phone opens your own page instead, so contributors couldn't find it. It's now there too, under **Help**, just above Sign out. This applies to everyone with an account, including editors, moderators and admins.
- **Reports still note the page you were on.** If you open Report a bug from your Profile page, the report records the page you came from, not the Profile page itself.


### Bug Fixes

* **bugs:** show Report a bug on the signed-in You page ([363f8df](https://github.com/fr4d96/KakiNotes/commit/363f8df2137ff3acd6487393e1912d1d390fe866))

## [4.11.0](https://github.com/fr4d96/KakiNotes/compare/v4.10.2...v4.11.0) (2026-11-28)


### Tell us when something breaks: a new "Report a bug" button

#### For readers and contributors

- **Report a bug in a few taps.** Open Settings (the Profile tab on a phone) and tap **Report a bug** under Help. The home page footer has the same link. Describe what went wrong, and press Send report. You don't need an account.
- **We know where it happened.** The report includes the page you were on and your browser type, so you don't have to explain them. Only the page address is kept, never the rest of the link, so private links and sign-in codes are never saved. Please don't type passwords or personal details into the report.
- **Sensible limits.** A report needs at least 10 characters and can be up to 2,000. To keep out spam, one person can send up to 10 reports an hour if signed in, or 5 an hour from one internet connection if not.

#### For the site admin

- **A list of every report.** Admins have a new **Bug reports** page (Profile → Staff → Bug reports on a phone, or Bugs in the admin header). It lists reports newest first. You can filter by Open, Triaged, Fixed or Won't fix, and change a report's status. Changing the status is only a label: nothing gets fixed automatically.
- **Private by design.** Only admins can read reports. Editors, moderators and readers can't, and nobody can change what a report says.


### Features

* **bugs:** Report a bug dialog and admin-only bug list ([9d96d93](https://github.com/fr4d96/KakiNotes/commit/9d96d93ceebabc4c7006a6e408def5adb0bb9480))

## [4.10.2](https://github.com/fr4d96/KakiNotes/compare/v4.10.1...v4.10.2) (2026-11-28)


### KakiNotes now runs from its own home server, with tighter sign-in protection

#### For readers

- **The site is back.** notes.kakihub.my went offline when its free hosting plan ran out of computing time. It now runs on a small server of its own, connected through Cloudflare, so it no longer has a monthly computing limit to hit. Nothing looks different.

#### For contributors

- **Sign-in protection works properly again.** Kakinotes limits how many times anyone can try to sign in from the same internet connection. On the new hosting, that limit could be dodged by someone faking where their requests came from. It now always uses the real address that Cloudflare reports. The limit per email address was never affected.


### Bug Fixes

* **security:** read the reader's IP from cf-connecting-ip behind Cloudflare ([d1f37aa](https://github.com/fr4d96/KakiNotes/commit/d1f37aad1051ea06d84d73df83360c143996068b))

## [4.10.1](https://github.com/fr4d96/KakiNotes/compare/v4.10.0...v4.10.1) (2026-11-28)


### A shorter story page, and the total cost of a whole trip

#### For readers

- **See what a whole trip cost.** A main story with sub-stories now has a "This story | Total Trip Cost" switch above its cost breakdown. "This story" shows that story's own costs, as before. "Total Trip Cost" adds up the main story and all its published sub-stories, merges their categories, and lists which stories the total comes from. Costs in a different currency from the main story are left out of the total, and the page says how many were left out.
- **Much less scrolling on a phone.** The story page has been reorganised so the photos come first. The writer's name and the Share button sit on one line. Below them, a short info strip shows the trip dates and number of days, reading time, and quick jumps to the costs, photos and sub-stories. Costs open with the total, a slim bar and the top three categories, with the full chart behind "See full breakdown". One long road-trip story went from about 3,660 to 2,650 pixels tall.
- **A bar that follows you down the page.** A bar stays at the top as you scroll (Story, Costs, Sub stories, Related) and shows which part you're reading. Tap a part to jump to it.
- **Nothing at the top of a story slides sideways any more.** Places and tags wrap onto new lines. If there are more than five, a "+N" button shows the rest.
- **Taps feel like taps.** Story cards, and the sub-story tiles at the end of a main story, now do a small bounce when you tap them.
- **Rounded story photos.** On phones, story photos used to run edge to edge with square corners. They now sit inside the page with rounded corners, and so do photos inside the story text.

This applies to New Zealand, China and Malaysia stories, which share the same page.

#### Behind the scenes

- The job that made the small card copies of photos now renews its Google Drive access when it runs longer than an hour. All 858 existing photos have their copies.

### Features

* **cards:** story cards bounce softly when tapped ([89f3e57](https://github.com/fr4d96/KakiNotes/commit/89f3e5726754374be3c925c2237f1bd82a225401))
* **cards:** sub story tiles bounce on tap like story cards ([edf77ad](https://github.com/fr4d96/KakiNotes/commit/edf77ad14f329968e45dde6dd5b1c501b3eff426))
* **story:** story page header fits the screen, no sideways swiping ([296da47](https://github.com/fr4d96/KakiNotes/commit/296da47d67e922ff462e368fa9613e642341a97f))
* **story:** story-first story page and a Total Trip Cost view ([a6fbd84](https://github.com/fr4d96/KakiNotes/commit/a6fbd84143742c2c910e32558b8529974f72eb74))


### Bug Fixes

* **scripts:** refresh the Drive token in the card-size backfill ([3a7412a](https://github.com/fr4d96/KakiNotes/commit/3a7412a858f0af88483306afe61e8acc43446202))


### Miscellaneous Chores

* release 4.10.1 ([ee147b4](https://github.com/fr4d96/KakiNotes/commit/ee147b4662e8b72743f66eb899f2c911be28dbd2))

## [4.10.0](https://github.com/fr4d96/KakiNotes/compare/v4.9.1...v4.10.0) (2026-11-27)


### Older notifications, and lighter story-card photos

#### For contributors

- **You can now reach all your notifications.** The Notifications page used to show only your newest 50, and anything older was gone from view. It now shows 20 at a time, with a "See more" button at the bottom that loads the next 20 until you reach the end.
- **Two small copies of each photo go into your Google Drive.** Kakinotes now keeps two smaller versions of every story photo (for story cards) in a "Card sizes" folder inside that story's folder. New photos get them when you add them, and photos you'd already added have been given theirs too. They're made from the same cleaned-up copy that's already shown publicly, with photo location and camera details removed, never from your original. Deleting the story's folder in Drive still removes everything.

#### For readers

- **Story-card photos are lighter.** Cards now load a ready-made small photo instead of the site shrinking the full-size one each time it's viewed. Nothing looks different; it keeps the site within its free hosting limits.

### Features

* **media:** store the two card sizes of Drive photos ([7e8ac4a](https://github.com/fr4d96/KakiNotes/commit/7e8ac4a2fccd5d3b6fb70500467e130eda524d38))
* **notifications:** load the inbox 20 at a time with "See more" ([d29fa70](https://github.com/fr4d96/KakiNotes/commit/d29fa70dd0bcb20d6334984ce246a2d2b93ffd40))

## [4.9.1](https://github.com/fr4d96/KakiNotes/compare/v4.9.0...v4.9.1) (2026-11-26)


### A small fix for the Stories page

#### For readers

- **"Load more stories" works again.** On a Stories page with more than 20 stories, the button at the bottom used to reload the same first 20 stories. It now shows the next ones. You'd have noticed this in the China section, which is the first one with that many stories.

### Bug Fixes

* **stories:** Load more opens the next page of stories ([852fb88](https://github.com/fr4d96/KakiNotes/commit/852fb88cb833b76e0178b007167705507f229b74))

## [4.9.0](https://github.com/fr4d96/KakiNotes/compare/v4.8.0...v4.9.0) (2026-11-26)


### Malaysia joins Kakinotes

#### For readers

- **A new Malaysia section.** Pick 🇲🇾 Malaysia in the country picker, the flag in the top bar or Settings, and Kakinotes opens on Malaysia's own home page at `/my`.
- **Everything New Zealand has.** Malaysia gets the same home page (photo wall, browse by place, latest stories, search), the same Stories filters, contributor pages, journey maps, a costs page and an About page.
- **Only Malaysia, nothing else.** While you're in Malaysia you only see Malaysia's stories, places, tags, contributors and costs. New Zealand and China stay in their own sections.
- **Travel and living stories.** Malaysia is about travelling or living there, not Working Holiday Visas, in English and Chinese.
- **Its own places, tags and money.** All 13 states and 3 federal territories with 37 towns, Malaysia-specific tags (street food, heritage towns, balik kampung…), and amounts in ringgit. The Stories filter has cost ranges in RM.
- **A Malaysia quiz.** "Not sure where to start?" asks Malaysia's own questions and suggests somewhere like Penang, Langkawi or the Cameron Highlands.

#### For contributors

- **Write about Malaysia.** Choose Malaysia in the top bar, then start a new story. It's filed under Malaysia, with Malaysia's places and tags.
- **A journey map of Malaysia.** Pin your published Malaysia stories on a map of the peninsula and Borneo. Trips between the two fly instead of taking the ferry. Your New Zealand map and your Malaysia map are kept separate.

#### Fixed

- **"Explore stories" after the quiz works again.** It used to point at a part of the home page that no longer exists. It now opens the Stories page.

### Features

* **country:** Malaysia, a third country with every New Zealand feature ([027d365](https://github.com/fr4d96/KakiNotes/commit/027d36587f2885118232f15a124ba155298f3e6e))

## [4.8.0](https://github.com/fr4d96/KakiNotes/compare/v4.7.6...v4.8.0) (2026-11-25)


### Reviewing stories is quicker

#### For moderators

- **Publish several stories at once.** In the Stories queue, tap Select, tick the stories you have read, then Approve and publish. Before anything goes live you see how many replace a live story and how many have an open report.
- **Nothing slips through.** Each story is checked first. One with no text, no valid consent or an unfinished photo is held back with the reason, and the others still publish.
- **Moderation looks like the rest of Kakinotes.** The queue, review, reports, takedowns and overview screens have the app's own look, with the sections in a floating bar at the bottom of the phone.
- **Review the story the way readers will see it.** Photos come first, then the words, then the checks. The story's country and the right currency are shown, and after a decision you can go straight to the next story.
- **A simpler app for moderators.** Moderators see only what they need: Overview, Stories, Reports, Takedowns and Profile. Writing features are no longer shown to them.

#### For contributors

- **A first story that was sent back or turned down can be revised.** You can start a new version of it and submit it again.

#### For everyone

- **Clearer privacy, terms and copyright pages.** They now say how takedown requests and reports really work, how to ask for full deletion, and what is kept when someone leaves an affirmation note.

#### Fixed

- **An approval that failed partway can be tried again.** Before, the story could only be rejected or sent back.
- **Photos are freed when a story leaves review.** They no longer stay locked after a story is sent back, rejected or withdrawn.
- **The photo check on the review screen is right.** It used to show a warning on every first story with photos, even when they were ready.

#### Behind the scenes

- **Lighter on the server.** Publishing several new stories clears the saved photo copies once per batch instead of once per story, and the queue no longer loads every story in advance.

### Features

* **moderation:** approve several stories at once, in an app-style moderator UI ([0be879d](https://github.com/fr4d96/KakiNotes/commit/0be879d9fdb3205e96b74292f4ff8916b26e3e4e))


### Bug Fixes

* **legal:** say how takedowns, reports and affirmation notes really work ([fe9982c](https://github.com/fr4d96/KakiNotes/commit/fe9982c4905a30a224758389f4c36378cb5bea36))
* **moderation:** a failed approval can be retried ([218b614](https://github.com/fr4d96/KakiNotes/commit/218b6142694cdde97ba4eeb34e8ce9de8ac2826d))
* **moderation:** release photos when a story leaves review ([1e6496e](https://github.com/fr4d96/KakiNotes/commit/1e6496ed707cb48be6d5b191284b7aaffb7d2a49))
* **stories:** a rejected or sent-back first story can be revised ([0663492](https://github.com/fr4d96/KakiNotes/commit/06634927af7f498a26c4e4b9edd5f314b05d15c0))

## [4.7.6](https://github.com/fr4d96/KakiNotes/compare/v4.7.5...v4.7.6) (2026-11-25)


### Photos stay quick to load

#### For everyone

- **Photos are cleared from fast storage less often.** Copies of story photos are kept closer to readers so they load quickly. Adding a pin to a journey, filing a story in a folder, changing a profile or picture, or moving photos to Google Drive used to clear every copy on the site, and the next readers had to wait for them again. Those changes now leave the copies alone, and the pages they affect still update straight away.
- **Removing a story works as before.** When a story is taken down or archived, the saved copies of its photos are still cleared at once. Publishing a story or an update still clears them too.

#### Behind the scenes

- **New checks guard photo removal.** They fail if a takedown stops clearing photos, or if the rule for who can see a photo starts to depend on something these changes touch.

### Performance Improvements

* keep cached photos when an action changes no photo ([edd8f8e](https://github.com/fr4d96/KakiNotes/commit/edd8f8ec6b88b0e69599e99a168264a99e999b6f))

## [4.7.5](https://github.com/fr4d96/KakiNotes/compare/v4.7.4...v4.7.5) (2026-11-25)


### Lighter on the server

#### For everyone

- **Story cards use two photo sizes instead of three.** Cards now load either a small or a large version of each photo. On some tablets and computers the photo may be slightly sharper and a little larger to download.
- **If a photo looks missing on a page you left open,** refresh the page once.

#### Behind the scenes

- **Search engines and other bots are asked to skip the resized card photos.** Full story photos and link previews can still be found.
- **Updates that only change notes or the version number no longer need to rebuild the site.** This should keep photos saved closer to readers for longer.

### Bug Fixes

* use less server time on photos and deployments ([8e8b917](https://github.com/fr4d96/KakiNotes/commit/8e8b917b23aa1443ba05c76809815742da880a4b))

## [4.7.4](https://github.com/fr4d96/KakiNotes/compare/v4.7.3...v4.7.4) (2026-11-24)


### Cleaner country switching and up-to-date information pages

#### For everyone

- **Switching country now opens a fresh page.** Changing from China to New Zealand could sometimes leave the China story on screen. Choosing a country now fully loads that country's home page, so the previous country's page should no longer linger.
- **No more circle around the close button.** Opening a pop-up with a tap or click no longer draws a ring around the close button. If you use a keyboard, a slimmer ring still shows where you are.
- **Author pictures link to profiles.** When an author has made their profile public, their picture on a story now opens it, as their name already did. Authors who have not made their profile public are still not linked.
- **Information pages rewritten.** About, Privacy, Terms, Community Guidelines and Copyright & Removal now describe the app as it is today, in English and Chinese. Copyright & Removal lists an email address for copyright claims and takedown requests.

### Bug Fixes

* country switch, pop-up focus ring, author link and updated legal pages ([c96f0a4](https://github.com/fr4d96/KakiNotes/commit/c96f0a41d54d71e191cd34016cae73471b2bf853))

## [4.7.3](https://github.com/fr4d96/KakiNotes/compare/v4.7.2...v4.7.3) (2026-11-23)


### Photo uploads that keep working

#### For contributors

- **Failed uploads no longer use up your photo slots.** Each story holds up to 12 photos. A photo that failed to upload used to keep one of those 12 places for good, so a story with 7 photos could be told it was already full. A failed upload now gives its place back straight away, and any older stuck places are cleared the next time you add a photo.
- **One dropped connection no longer stops every later photo.** If your phone lost the reply after a photo had already gone through (for example when the screen locked), every photo after it failed with an "out of date" error until you reloaded the page. The app now recognises the photo was added and carries on, so the next photos upload normally.

### Bug Fixes

* **upload:** failed or retried photo uploads no longer block later ones ([594d372](https://github.com/fr4d96/KakiNotes/commit/594d3721fea2a76d0b3e364d67ea14b045aa5d24))

## [4.7.2](https://github.com/fr4d96/KakiNotes/compare/v4.7.1...v4.7.2) (2026-11-22)


### Smooth pop-ups on iPhone, and keyboard photo reordering

#### For everyone

- **Pop-ups now slide and fade on iPhone.** On an iPhone, especially in the home-screen app, pop-ups used to appear and disappear with no animation. They now slide up from the bottom (country picker, filters, share, account menu, photo details) or fade in (confirm boxes, sign in), and slide or fade away again when closed. If Reduce Motion is on in your iPhone's settings, they still appear instantly.

#### For contributors

- **Reorder your photos with the keyboard.** Tab to a photo and a "Move" button appears. Press Space to pick the photo up, use the arrow keys to move it, and press Space again to drop it (Escape puts it back). Dragging works as before.

### Bug Fixes

* **dialogs:** pop-ups animate on iPhone ([378364c](https://github.com/fr4d96/KakiNotes/commit/378364c187fce4b69dec5f400cd1cd73224d7782))
* **photos:** reorder photos with the keyboard again ([880206b](https://github.com/fr4d96/KakiNotes/commit/880206bb34e7c87adfe4bcafc35b7f7d7dd40d27))

## [4.7.1](https://github.com/fr4d96/KakiNotes/compare/v4.7.0...v4.7.1) (2026-11-22)


### Calmer photo details, and uploads that survive a locked screen

#### For contributors

- **Photo details pop up instead of pushing your photos around.** Tapping Details on a photo now opens a panel from the bottom of the screen, like the country picker, so the rest of your photos stay where they are. It holds the caption, Set as cover and Delete photo. To change the order, drag a photo (press and hold first on a phone); the Earlier / Later buttons are gone.
- **Uploads keep going when your screen goes black.** While photos are uploading, the app now keeps your screen awake. If it locks anyway, the upload waits and carries on when you come back instead of failing the photo.

### Bug Fixes

* **photos:** photo details open in a sheet instead of pushing the grid ([8990c5d](https://github.com/fr4d96/KakiNotes/commit/8990c5dfa4b3fd6774ec9c79c871f92d97e6384d))
* **upload:** photo uploads survive the screen going black ([bee6fd1](https://github.com/fr4d96/KakiNotes/commit/bee6fd1b9acdd48ba7d4f4f55d3825404c0a68ce))

## [4.7.0](https://github.com/fr4d96/KakiNotes/compare/v4.6.0...v4.7.0) (2026-11-21)


### Smaller story cards on contributor pages

#### For readers

- **More stories at a glance on a contributor's page.** A contributor's public page now lists their published stories as small cards, two per row on a phone, the same as the home page and the Stories tab. Swipe a card's photo to see the story's other published photos.

### Features

* **profile:** published stories as small cards ([98bf8d1](https://github.com/fr4d96/KakiNotes/commit/98bf8d14f28acf5194899a8a16d6c7054cc5cd03))

## [4.6.0](https://github.com/fr4d96/KakiNotes/compare/v4.5.0...v4.6.0) (2026-11-21)


### China stories in yuan, and one "You" page

#### For readers

- **China stories show costs in yuan.** Expenses on a China story are now recorded and shown in Chinese yuan (CN¥) instead of New Zealand dollars. New Zealand stories are unchanged.
- **Cost filter on New Zealand stories only.** The "cost" filter on the stories page uses New Zealand dollar ranges, so it now only appears on the New Zealand stories page.
- **Tags belong to a country.** The tags you can filter by on each country's stories page are now that country's own tags, so China stories no longer offer New Zealand tags.
- **New app icon.** The logo keeps its pencil sketch, but the "New Zealand" wording and map are replaced by a small drawing of mountains, a sun and two birds. If you added Kakinotes to your iPhone home screen, remove it and add it again to see the new icon.

#### For contributors

- **One "You" page.** Tapping your avatar in the bottom bar now opens a single page with everything about your account and settings: your name, bio, country and page address; your username and account name; Google Drive; your places (My Photos, notes, notifications); and this device's appearance, story country and language. Tap any row to change it right there, then Save.
- **Shorter, tidier bios.** Bios are now up to 300 characters, with a live count as you type, and the line breaks you type are kept on your public page.
- **Listed straight away.** When you set up how you appear on stories, you get a page address made from your name if you don't choose one, so you show up in Contributors right away.
- **Expenses in the story's own currency.** When writing a China story, you enter costs in yuan. Amounts you already entered stay in New Zealand dollars, and a story's country can't be changed if that would change the currency of amounts already in it.
- **My Photos follows the country you've picked.** With China chosen at the top, My Photos now only lists your China stories' photos.
- **Wording fix.** Starting a new China story no longer mentions New Zealand.

#### Behind the scenes

- **Database backups.** A new command saves a copy of the database to an external drive.

### Features

* **account:** one "You" page for account and settings ([2bd5532](https://github.com/fr4d96/KakiNotes/commit/2bd55324f6abb3bfee8e20ad131f41e8002cd6b8))
* **brand:** app icon without the "New Zealand" wording ([838dc32](https://github.com/fr4d96/KakiNotes/commit/838dc32216b73bdd489415eadc9ac95b12b5660f))
* **currency:** each country records amounts in its own currency ([03b823a](https://github.com/fr4d96/KakiNotes/commit/03b823ad215c284c798e1a3ccd003852696ef7f0))
* **tags:** tags belong to a country ([084a35d](https://github.com/fr4d96/KakiNotes/commit/084a35df95e4e62c978f7b79a0ba1fe738275ef1))


### Bug Fixes

* **my-photos:** show only the selected country's stories ([1e02978](https://github.com/fr4d96/KakiNotes/commit/1e02978a792aa11f31da2dc5b927cea45e2780a3))
* **new-story:** New Zealand wording under China ([01c8160](https://github.com/fr4d96/KakiNotes/commit/01c8160b07f6441b8caf6df1813122d30cab3e2c))

## [4.5.0](https://github.com/fr4d96/KakiNotes/compare/v4.4.1...v4.5.0) (2026-11-21)


### Share a story, and tabs that remember where you were

#### For readers

- **Share any story.** Every story page now has a Share button next to the author's name. It opens a share card showing the story's cover, title, author and place, with buttons to copy the link, send it on WhatsApp, or email it. On an iPhone there's also a More button that opens the phone's own share menu. On a phone the card slides up from the bottom; on a computer it opens in the middle of the screen.
- **Copy link works inside other apps too.** If you opened Kakinotes from WhatsApp or Instagram, copying the link still works, and the button tells you straight away whether it copied.
- **Better link previews.** When you paste a story link into WhatsApp or other chat apps, the preview now shows the story's title, short description and cover photo.
- **Tabs remember where you were.** On a phone, if you're reading a story and switch to another tab, tapping Stories brings you back to that same story, at the same spot on the page. Every tab does this. Tap the tab you're already on to go back to its main page.
- **No more reloading when you come back.** A page you looked at in the last 5 minutes now appears instantly when you return to it, instead of showing a loading screen first.

#### For contributors

- **One "Your story is live" notification per story.** You used to get this notification again every time an edit to an already-published story was approved. Now you get it once, when the story first goes live.

#### Behind the scenes

- **App Store plan.** A written plan for putting Kakinotes on the App Store. Nothing has been built yet.
- **Automatic checks are working again.** The automatic checks that run before each release were still pointing at the old database and had been failing since the move on 13 November. They now use the current one.

### Features

* **nav:** phone tabs remember their page and scroll ([7a57775](https://github.com/fr4d96/KakiNotes/commit/7a577752a05dfe9f1110b18bb0f25c80148d35ac))
* **stories:** share sheet on public story pages ([278cfbd](https://github.com/fr4d96/KakiNotes/commit/278cfbdfd65d2652795431d818bdd73273479cf8))


### Bug Fixes

* **notifications:** one "Your story is live" notification per story ([aca38cd](https://github.com/fr4d96/KakiNotes/commit/aca38cd304240d40ea5cae72ed8fe28b0725bee7))

## [4.4.1](https://github.com/fr4d96/KakiNotes/compare/v4.4.0...v4.4.1) (2026-11-19)


### PDF imports look the same everywhere

#### For editors

- **Imported PDF pages keep their text.** Some PDFs use a standard font like Helvetica or Times without including it in the file. The importer used to borrow the font from whatever machine it ran on, so on the live site's servers that text could vanish and different pages could come out looking identical. It now uses its own built-in copies of those fonts, so imported pages render the same everywhere.

### Bug Fixes

* **pdf-import:** render standard fonts from pdfjs, not the machine ([064b52d](https://github.com/fr4d96/KakiNotes/commit/064b52dfd72ebf39985574c9263c24585b4e4c01))

## [4.4.0](https://github.com/fr4d96/KakiNotes/compare/v4.3.0...v4.4.0) (2026-11-19)


### Optional places, a country flag in the phone header, and story folders with covers

#### For contributors

- **Places are optional now.** You no longer have to add a location before you can submit a story. Plenty of stories aren't about one place (how the visa process went, what you packed, looking back on the whole year), so the Locations field has lost its "required" mark. Public stories still need at least one tag; a title and your story are still needed as before.
- **The country flag is back in the phone header.** When you're signed in on a phone, the top right now shows the bell and your country's flag, instead of a + button. Tap the flag to switch between New Zealand and China. To start a new story, use the New story button on My Stories.
- **A cleaner flag.** The country picker is now just the flag, with no little arrow after it, on phones and on bigger screens.
- **Story folders show your covers.** On the Story folders page, every main story and sub story now shows a small picture of its cover photo instead of a plain folder icon, so you can tell them apart at a glance.
- **Recent stories first when adding sub stories.** The "Add sub stories" list now shows your most recently updated stories at the top, instead of sorting them A to Z. Stories already in the folder still come first.

#### Behind the scenes

- **Travel style is fully removed.** Version 4.3.0 took travel style out of the site; this release finishes the job by removing it from the database too. Nothing changes on screen.

### Features

* **folders:** cover thumbnails and last-updated order for sub stories ([48dfeba](https://github.com/fr4d96/KakiNotes/commit/48dfeba51c155a604fcd9f2dbc2e076e19fbeb34))
* **header:** country flag replaces the + on the phone header ([edf7b92](https://github.com/fr4d96/KakiNotes/commit/edf7b92e4f30d327e871ca20a0cdc0b61dc7dbdb))
* **stories:** make location optional ([11b6fe0](https://github.com/fr4d96/KakiNotes/commit/11b6fe061f3b291f9f5435ac63bb266cf1c82279))

## [4.3.0](https://github.com/fr4d96/KakiNotes/compare/v4.2.6...v4.3.0) (2026-11-19)


### Better related stories, a simpler story form, and fixes for iPhone

#### For readers

- **Related stories that actually relate.** At the bottom of a story, the suggestions are now picked by what they have in common with it — the same places first, then the same region, then shared tags — instead of just the newest stories nearby. The story you're reading and its own sub-stories no longer take up a slot.
- **One less filter.** The "travel style" filter on the stories page is gone. Old links that used it still open fine; they just show all stories.

#### For contributors

- **Travel style removed from the story form.** The Trip step no longer asks for a travel style, and it no longer appears in exports or for moderators. Nothing you've written is lost.
- **The formatting toolbar stays with you.** In a long story, the toolbar (headings, bold, lists, quotes) now stays just under the top of the screen as you scroll, so you don't have to scroll back up to format.
- **Photo uploads survive a locked screen.** If your iPhone locks while photos are uploading, they now show "Paused — resumes when you're back" and carry on where they left off when you return, instead of failing.
- **The notification bell no longer gets stuck.** If your notifications can't load, the bell now offers "Try again" after a few seconds instead of showing "Loading…" forever.

### Features

* **stories:** related stories match by shared places and tags ([8e521f7](https://github.com/fr4d96/KakiNotes/commit/8e521f72a79e2169a093efca78a019faae2e8043))
* **stories:** remove travel style ([80e6c21](https://github.com/fr4d96/KakiNotes/commit/80e6c215ba168d13e4aa6b50558d7f85349189f8))


### Bug Fixes

* **editor:** formatting toolbar stays on screen in long stories ([1831ebb](https://github.com/fr4d96/KakiNotes/commit/1831ebbc9e929492f7210874cfc616da863e187e))
* **notifications:** bell no longer sticks on "Loading…" ([0449faf](https://github.com/fr4d96/KakiNotes/commit/0449faff1a7cc07b7eb7204706df29f349af0f76))
* **uploads:** resume photo uploads after an iPhone screen lock ([7352e36](https://github.com/fr4d96/KakiNotes/commit/7352e361b86e3a22b014e491971f5f3aed3ab2d2))

## [4.2.6](https://github.com/fr4d96/KakiNotes/compare/v4.2.5...v4.2.6) (2026-11-19)


### Sort your stories in My Stories

#### For contributors

- **New Sort button.** Next to Filters there's now a sort button (⇅). On a phone it opens a sheet; on a bigger screen it's a dropdown with an order button beside it.
- **Six ways to sort.** Last edited, date created, title (A–Z), trip date, trip year, and trip month — the last one puts all your January trips together whatever the year, handy for comparing seasons. Each can be flipped the other way.
- **Nothing moves until you choose.** The list still starts as "last edited, newest first", exactly like before. Stories without a title or a trip date always go to the end, so they never crowd the top.
- **It remembers.** Your chosen order sticks on that device the next time you open My Stories.

#### Behind the scenes

- **Smoother loading of My Stories.** Fixed a glitch where the page's first draw on the server didn't match your browser's, which made it redraw the photos on load.

### Features

* **my-stories:** sort by title, trip date, trip year, trip month, edited or created ([ffa6968](https://github.com/fr4d96/KakiNotes/commit/ffa69689f3ac5bd79bf740ee1dc57e552a848b7f))


### Bug Fixes

* **my-stories:** stop LazyMount hydration mismatch ([4b80fd2](https://github.com/fr4d96/KakiNotes/commit/4b80fd240ac547284df1bb6e65e9ba608aaca055))

## [4.2.5](https://github.com/fr4d96/KakiNotes/compare/v4.2.4...v4.2.5) (2026-11-19)


### A matching My Stories title on bigger screens

#### For contributors on tablets and computers

- **The "My Stories" title matches the home page.** On a tablet or computer, the big title at the top of My Stories now uses the same size and spacing as the home page heading. It's a little smaller on wide screens and a little larger on tablets than before. Phones look the same.

### Bug Fixes

* **my-stories:** big-screen heading uses the DESIGN.md display step ([c1dce32](https://github.com/fr4d96/KakiNotes/commit/c1dce320978a7790feb017010e0384a23dfdc619))

## [4.2.4](https://github.com/fr4d96/KakiNotes/compare/v4.2.3...v4.2.4) (2026-11-19)


### A clearer filter badge in My Stories

#### For contributors

- **The filter count is easier to read.** When you turn on filters in My Stories, the little number on the filter button is now a bit bigger and sits in a slightly larger dot, so it's readable at a glance and two-digit counts still fit.
- **Text sizes tidied up.** The "My Stories" page title now uses the same text sizes as the rest of the site.

### Bug Fixes

* **my-stories:** heading and filter badge use DESIGN.md type steps ([5579c7c](https://github.com/fr4d96/KakiNotes/commit/5579c7c29c93167b03cacc91313ef18608411814))

## [4.2.3](https://github.com/fr4d96/KakiNotes/compare/v4.2.2...v4.2.3) (2026-11-19)


### "Edit" everywhere

#### For contributors

- **The preview page's button now just says "Edit".** When you preview one of your published stories, the button to change it says "Edit" instead of "Edit this story", matching the cards in My Stories. It still asks you to confirm before starting an update, and your live story stays up while the update is reviewed.

### Bug Fixes

* **story:** the preview page's edit button says just "Edit" ([73510e7](https://github.com/fr4d96/KakiNotes/commit/73510e769ed87f46acb3a523d923ff7edb8fde28))

## [4.2.2](https://github.com/fr4d96/KakiNotes/compare/v4.2.1...v4.2.2) (2026-11-19)


### Zoom into photos, simpler story cards, and your name on the tab bar

#### For readers

- **Zoom into any photo.** Open a photo full screen and pinch to zoom in, up to four times its size, or double-tap to zoom straight in on the spot you tapped. While zoomed in, drag with one finger to look around; double-tap again to zoom back out. Swiping to the next photo and dragging down to close work again once you're back at normal size. On a keyboard, + and − zoom and 0 resets.

#### For contributors

- **One Edit button per story.** Each card in My Stories now has one clear button — usually just "Edit" — instead of a row of small icons.
- **Everything else is under ⋯.** Preview, Edit anyway, Delete and Take down (or Cancel takedown request) are now in the ⋯ menu on each card. On a phone it slides up from the bottom of the screen. Delete and Take down still ask you to confirm first.
- **Your name on the tab bar.** The Profile tab now shows your username, or your display name if you haven't set a username, next to your avatar. Only you see it.

### Bug Fixes

* **my-stories:** one Edit button and a ⋯ menu on each story card ([be5610e](https://github.com/fr4d96/KakiNotes/commit/be5610ed477c5d53a9ea6ef41622d13a30ad1e50))
* **nav:** label the Profile tab with the viewer's username ([67569e3](https://github.com/fr4d96/KakiNotes/commit/67569e3d29f53601f34ca03b4c5e240efaf5692f))
* **photos:** pinch and double-tap zoom in the photo viewer ([a84ee23](https://github.com/fr4d96/KakiNotes/commit/a84ee23decbd3a432108ceee8ea5f187687861b9))

## [4.2.1](https://github.com/fr4d96/KakiNotes/compare/v4.2.0...v4.2.1) (2026-11-19)


### A faster, tidier My Stories

#### For contributors

- **My Stories opens much faster when you have lots of stories.** It now shows your first 12 stories straight away and loads more as you scroll down. There's also a "Show more" button if you'd rather tap.
- **Photos load as you reach them.** A story's cover and photos only load when you scroll near them, and stories folded away under Drafts don't load their photos until you open the section. A grey placeholder holds each photo's place, so the page doesn't jump around.
- **Jump straight to Drafts, In review or Published.** New buttons at the top of the list show how many stories you have in each, and tapping one shows just those. The story count underneath follows your choice.
- **Cleaner story cards.** Each story is now a rounded card with a bigger cover, its title, its status, and when you last updated it. Every button you had before is still there.
- **A smoother first load.** While the page loads you see the outline of your list instead of a blank screen.

### Performance Improvements

* **my-stories:** load stories in batches and redesign the list ([b6bafa9](https://github.com/fr4d96/KakiNotes/commit/b6bafa990af36c7d748cf782fd2bb3e1b37e7524))

## [4.2.0](https://github.com/fr4d96/KakiNotes/compare/v4.1.0...v4.2.0) (2026-11-18)


### Your avatar on your stories, and tidier story pages

#### For contributors

- **Your avatar now shows on your stories.** If a story shows your name, it now shows the avatar you picked too, even if your contributor profile isn't public. Before, those stories showed just your first initial. Stories you publish anonymously still show neither your name nor your avatar.
- **Avatars are easier to see.** Next to the author's name on a story, an avatar is now drawn full size instead of as a tiny speck.

#### For readers on phones

- **The top bar on a story is more useful.** At the top it shows the Kakinotes logo and name; once you scroll past the story's title, the bar shows the title instead, so you always know what you're reading.
- **A neater end to each story.** The "one person's experience, not advice" note and "Report this story" now sit together, without the big empty gaps around them.
- **Related stories are smaller.** They now use the same small cards as the Stories tab, two to a row, so you can see more of them at a glance.

### Features

* **story:** byline avatars follow the name; tidier story pages ([10dae3c](https://github.com/fr4d96/KakiNotes/commit/10dae3cc32ee42f58d6f8d230cb2c3672cb40f58))

## [4.1.0](https://github.com/fr4d96/KakiNotes/compare/v4.0.0...v4.1.0) (2026-11-18)


### Your profile, one tap away, and no more flashing screens

#### On phones

- **A Profile tab.** The bottom menu has a fifth tab showing your own avatar. Tap it for your profile: My Photos, Affirmation notes, Account, Notifications and About, then your avatar, country, appearance and language, with Sign out at the very bottom.
- **Start a story from anywhere.** The top-right corner now has a blue + button that opens a new story, where your avatar used to be. The bell is still beside it.
- **Choose your country on your profile.** The flag has moved from the top bar to a Country section on your profile (or in Settings from the ☰ menu if you're not signed in). Switching keeps you on the same page.
- **Change your avatar when you want to.** Your avatar shows at the top of your profile; tap Change to pick a new one, so the full set of emoji no longer fills the screen.

#### For everyone

- **No more flashing between tabs.** Moving between Home, Stories, Folders, My Stories and Profile no longer blanks the whole screen. The top bar and bottom menu stay put, and only the page in between changes.
- **Tabs answer right away.** The tab you tap lights up straight away, even before its page has finished loading.

#### On computers

- Nothing moves: the avatar menu and the country flag stay in the top bar.

### Features

* **nav:** Profile tab, + for new stories, steady header and tab bar ([9093ce1](https://github.com/fr4d96/KakiNotes/commit/9093ce19b7ed9797deb97bd35cb0a0212ac38f02))

## [4.0.0](https://github.com/fr4d96/KakiNotes/compare/v3.14.0...v4.0.0) (2026-11-18)


### One place to choose your country

#### For contributors writing a story

- **No more country box in Places & tags.** The flag at the top of the screen is now the one place you choose a country, so the story editor doesn't ask again. The places you can pick are the ones in your story's country.
- **New stories start in the right country.** Start a story from anywhere (the menu, My Stories or the home page) and it now belongs to the country shown by the flag at the top. Before, most "New story" buttons started every story as New Zealand, even when you'd picked China.
- **Good to know:** a draft keeps the country it was started in. To write about another country, switch the flag at the top first, then start a new story.

### Features

* **editor:** country comes from the header, not the story editor ([4a1df2f](https://github.com/fr4d96/KakiNotes/commit/4a1df2fc38170b994c2bdd475e433a51660af78d))

## [3.14.0](https://github.com/fr4d96/KakiNotes/compare/v3.13.0...v3.14.0) (2026-11-18)


### A friendlier story editor, and your avatar in Settings

#### For contributors writing a story

- **The formatting buttons have room to breathe.** When you write your story, the buttons for headings, bold, lists, links and tables are bigger, grouped into three soft rounded sets, and use matching icons instead of a mix of symbols. On a phone you can still swipe the row sideways, and the edge fades so you can tell there's more.
- **Delete a photo in one tap.** Every photo in the Photos step now has a small bin button next to the zoom icon. Kakinotes asks "Delete this photo?" first, so a stray tap won't lose anything.
- **Travel style is about how you travelled.** Instead of Free, Budget, Mid-range or Comfort (how much you spent is already in the Expenses step), you now choose Road trip, Backpacking, Settled in one town, Work for stay (WWOOF, HelpX) or A mix of styles, or type your own. Stories that already used the old choices keep them.

#### For everyone signed in

- **Your avatar stays put.** It no longer disappears from the top bar after you tap Home.
- **Pick your avatar in Settings.** Choosing or changing your avatar has moved to the Settings screen, next to appearance, colour and language.

#### On phones

- **Page titles fit the top bar**, including when you start a new story.
- **"Saved" messages fit the screen.** They no longer run off the left edge, and they appear just above the bottom menu instead of covering it.

### Features

* story editor polish, avatar in Settings, phone header fixes ([7725044](https://github.com/fr4d96/KakiNotes/commit/77250447bfc29e7306391737eccf1a4a444f5e4e))

## [3.13.0](https://github.com/fr4d96/KakiNotes/compare/v3.12.0...v3.13.0) (2026-11-18)


### A glass tab bar

#### On phones

- **The menu bar at the bottom of the screen is now made of "glass".** It floats as a rounded bar just above the bottom of your screen, and you can see the photos and stories behind it, softly blurred, as you scroll. It works in both light and dark mode.
- **The tab you're on is easier to spot.** A soft glass bubble now sits behind it and slides over when you switch tabs, instead of the thin coloured line.
- **If your iPhone is set to Reduce Transparency**, or your browser can't do the blur, the bar stays solid so it's always easy to read.
- **The "back to top" button moved up a little**, so it sits just above the new floating bar.

### Features

* **nav:** liquid-glass floating tab bar on phones ([af0bbeb](https://github.com/fr4d96/KakiNotes/commit/af0bbebf647f72c79e4a0b5e5d0bb773ff9b0dc5))

## [3.12.0](https://github.com/fr4d96/KakiNotes/compare/v3.11.0...v3.12.0) (2026-11-17)


### A whole new look, and your own colours

#### For everyone

- **Kakinotes looks new.** Calmer and photo-first, like the apps you already use: story photos have soft rounded corners, and story cards are just the photo with the title underneath. Light mode is a soft warm gray instead of bright white, and dark mode is a warm charcoal instead of pure black, so long stories are easier on the eyes day or night. Text uses a friendlier, rounder font.
- **The top of the home page is alive.** Instead of the dotted night sky, a wall of real photos from people's stories drifts slowly by. Tap any photo to read that story. A small pause button stops the movement, and nothing moves if your phone is set to reduce motion.
- **Browse by place** is now a row of small photo tiles with the place name underneath.
- **New Settings screen.** Open it from the menu (or the settings icon at the top on a computer). Choose Light, Dark or Match device, and switch between English and 简体中文. The light-mode and language switches have moved here, so the menus are tidier.
- **Pick your own accent colour.** In Settings, choose from seven colours (Kingfisher, Cobalt, Grape, Rose, Pōhutukawa, Ember, Fern) or pick any colour you like. Kakinotes adjusts it slightly for light and dark mode so text on it always stays easy to read, and shows you a preview of both. It's remembered on your device.

#### For contributors

- **No more sign-up pitch once you're signed in.** The "Lived it? Share your story." panel on the home page only shows to visitors. On the China home page, "Share your story" now takes signed-in contributors straight to writing a new story.

### Features

* **design:** photo-first redesign, personal accent colours, Settings ([24fa7c3](https://github.com/fr4d96/KakiNotes/commit/24fa7c334a91ad11ceba556ea1d2e45d306f3867))

## [3.11.0](https://github.com/fr4d96/KakiNotes/compare/v3.10.1...v3.11.0) (2026-11-16)


### A home page that comes alive

#### For readers

- **The night sky at the top of the home page now moves on its own.** A soft light drifts from story to story, lighting each one up and showing its title and place for a moment — "Tongariro alpine crossing · Waikato" — before gliding on to the next. Before, it only reacted to a mouse, so on a phone it just sat still.
- **The stories twinkle.** Each story's cyan dot gently glows brighter and dimmer on its own rhythm, like stars.
- **Touch it to take over.** Drag your finger (or move your mouse) across it and the light follows you; let go and it carries on touring a few seconds later.
- **You can stop it.** A small pause button in the top-right corner of the hero stops all the movement; tap it again to start. If your phone is set to reduce motion, none of this moves at all.
- **Story names fit on small phones.** A story's name no longer runs off the edge of the hero on a narrow screen.

### Features

* **home:** a living hero -- a reading light that tours the stories ([e85e778](https://github.com/fr4d96/KakiNotes/commit/e85e77857bd73b6a93a72736100958000c1a5a7f))

## [3.10.1](https://github.com/fr4d96/KakiNotes/compare/v3.10.0...v3.10.1) (2026-11-16)


### Story folders follow your country

#### For contributors

- **Story folders now shows only the country you've chosen.** With China picked at the top, Story folders lists only your China stories; switch the flag to New Zealand to see and organise your New Zealand folders. When you add sub stories to a folder, you're only offered stories from the same country, so a China story can't end up in a New Zealand folder by accident.

### Bug Fixes

* **folders:** show only the chosen country's stories in Story folders ([d59d0ee](https://github.com/fr4d96/KakiNotes/commit/d59d0ee62c629530a081485af92c3ec46540a369))

## [3.10.0](https://github.com/fr4d96/KakiNotes/compare/v3.9.0...v3.10.0) (2026-11-16)


### Each country on its own, small story cards, and every photo in My Stories

#### For readers

- **Big or small story cards — small by default.** The Stories tab and the home page now show stories as small cards, two to a row on a phone: a photo you can swipe, the title, and the place and year. You see about three times as many stories before you have to scroll. Prefer the bigger cards with the opening lines and the writer's name? Tap the big-card button beside Filters on the Stories tab, or beside "See all" on the home page. Kakinotes remembers your choice on this device.
- **China and New Zealand are kept fully apart.** When you're in China, the Contributors page only lists people who have written about China, and a profile only shows their China stories, places and trip years. New Zealand stories no longer appear there.
- **No more "Working Holiday" on China pages.** A working holiday is a New Zealand thing, so China's pages now talk about travel instead — for example, the costs page is now "What a trip to China cost".

#### For contributors

- **My Stories follows your country.** With China chosen, My Stories shows only your China stories; switch the flag to New Zealand to see your New Zealand ones. If you haven't written about a country yet, it says so and offers to start one there.
- **Swipe through all your photos.** In My Stories, any draft or published story with more than one photo now lets you swipe through every photo right on its card, with dots — not just the cover. Your unpublished photos stay private: they only ever load for you.
- **A tidier toolbar on phones.** The folders button has gone from the My Stories toolbar on phones, because Folders now lives in the bottom tab bar. On a computer it's still there.

### Features

* **country:** keep each country's contributors and wording separate ([c572677](https://github.com/fr4d96/KakiNotes/commit/c5726775435661bf0f6fd0ffa662e0c91e456f30))
* **my-stories:** per country, swipe every photo, no phone folders icon ([beb9753](https://github.com/fr4d96/KakiNotes/commit/beb9753d21565ae003fdb475dbaed30720d35965))
* **stories:** big or small story cards, small by default ([079f4b7](https://github.com/fr4d96/KakiNotes/commit/079f4b7e98c6f1406e87f7a8a7101c00f065cb51))

## [3.9.0](https://github.com/fr4d96/KakiNotes/compare/v3.8.0...v3.9.0) (2026-11-16)


### Choose your country, and a tidier top bar

#### For everyone

- **Pick a country when you first open Kakinotes.** A "Where are you heading?" screen shows 🇳🇿 New Zealand and 🇨🇳 China. Choose one and you land on that country's home page. Links people share with you still open straight to the story.
- **Kakinotes remembers your country on this device.** Next time you open it, you go straight to your country, and the Home and Stories tabs stay in it everywhere — including My Stories and the story editor.
- **Switch countries from the flag at the top.** The flag next to "Kakinotes" opens a list of countries; tap one to switch. This replaces the "New Zealand | China" switch that used to sit on the home page.

#### On phones, signed out

- **Sign in is right there in the top bar**, as one clear button.
- **The ☰ menu** now holds About, Share your story, and the light/dark mode and language switches, which used to sit as separate buttons in the bar.
- The top bar is less crowded: the flag and menu are plain icons instead of outlined buttons.

### Features

* **country:** pick a country on first visit, switch it from a flag ([50f06bd](https://github.com/fr4d96/KakiNotes/commit/50f06bde03bbc654f6490362fe98e744aa3451b7))

## [3.8.0](https://github.com/fr4d96/KakiNotes/compare/v3.7.0...v3.8.0) (2026-11-15)


### Stories open straight on the title

#### For readers

- **Less empty space at the top of a story.** On a phone, a story now starts just under the top bar instead of after a large gap.
- **"Main story:" instead of "Part of:".** A sub story now shows "Main story: …" (主故事： in Chinese) above its title, linking back to the story it belongs to.
- **The "not advice" note has moved to the end.** "One person's experience — not immigration, legal, employment, tax, or financial advice" is still on every story, but it now sits after the story, just above the Report option, so the page opens on the title.

### Features

* **stories:** open story pages on the title ([a29fe4a](https://github.com/fr4d96/KakiNotes/commit/a29fe4ab82511e1fef1b51afb90c07cce1294e59))

## [3.7.0](https://github.com/fr4d96/KakiNotes/compare/v3.6.1...v3.7.0) (2026-11-15)


### Sub stories with real covers, swipeable related stories, and a bouncier app

#### For readers

- **Sub stories now show their own cover photos.** On a main story like "Queenstown Spots", the list at the bottom used to show a "no image" picture for every sub story when the writer didn't have a public profile. Each sub story now shows its real cover.
- **"More in this story" is now called "Sub stories"** (子故事 in Chinese), since they are stories filed under the main one.
- **Swipe through photos on related stories too.** The "Related stories" cards at the end of a story now let you swipe through each story's photos, with dots, like every other story card.
- **The app bounces like an iPhone app.** If you added Kakinotes to your home screen, scrolling past the top or bottom of a page now gives that familiar little bounce. Pulling down at the top to refresh bounces the page too.

### Features

* **app:** let the installed app bounce at the top and bottom like iOS ([c6aa647](https://github.com/fr4d96/KakiNotes/commit/c6aa6477e53b190305fd6e79a1b05d2eb15a840e))
* **stories:** show sub story covers and swipe related stories' photos ([553c819](https://github.com/fr4d96/KakiNotes/commit/553c8191280cc64a0155746e43ab850eef4d5ba6))

## [3.6.1](https://github.com/fr4d96/KakiNotes/compare/v3.6.0...v3.6.1) (2026-11-15)


### Lighter photos on story cards

#### For readers

- **Story cards load much less data.** The photos on story cards (home page, Stories tab and contributor profiles) are now small versions sized for the card, about a tenth of the full photo. Your phone picks the size that suits its screen, so cards appear faster and use less mobile data.
- Opening a story still shows its photos at full quality.

### Performance Improvements

* **media:** serve small 4:3 WebP card versions of Drive photos ([5c3744b](https://github.com/fr4d96/KakiNotes/commit/5c3744b86d5abce86cf0da809b8d042e71e8b75a))

## [3.6.0](https://github.com/fr4d96/KakiNotes/compare/v3.5.0...v3.6.0) (2026-11-15)


### Faster photos, and swiping on profile pages

#### For readers

- **Photos load much faster.** Photos used to be fetched again from the contributor's Google Drive after only 5 minutes, which could take up to 5 seconds per photo. They are now kept ready for a week, so most photos appear in a fraction of a second.
- **Swipe through a story's photos on contributor profiles too.** The story cards on a contributor's profile now work like the ones on the home page and the Stories tab: swipe sideways to see up to 10 photos, with dots showing where you are.

#### Privacy stays the same

- When a story is unpublished, archived or taken down, its photos stop being shown straight away. Keeping photos ready for longer doesn't change that: the stored copies are cleared the moment anything stops being public.

### Features

* **contributors:** swipe each story's photos on profile pages ([f2d4a3c](https://github.com/fr4d96/KakiNotes/commit/f2d4a3c0362ab903764d82f4568c23e8da0bad07))


### Performance Improvements

* **media:** cache published Drive photos for 7 days, purge on change ([3e4b394](https://github.com/fr4d96/KakiNotes/commit/3e4b3940d1dda32d84eda9b7d26d6826e4d7c622))

## [3.5.0](https://github.com/fr4d96/KakiNotes/compare/v3.4.0...v3.5.0) (2026-11-15)


### Swipe photos on the Stories tab, and an easy way back to the top

#### For readers

- **Swipe through a story's photos on the Stories tab too.** Like the home page, each story card now lets you swipe sideways through up to 10 of its photos, with dots showing where you are. On a computer, arrows appear when you hover over the photo. Tapping a card still opens the story.
- **A back-to-top button.** When you reach the bottom of a long page, a round arrow button appears. Tap it to glide back to the top. On a phone it sits just above the tab bar.
- **No more jump when opening the Stories page.** Tapping "See all" on the home page used to show a placeholder shaped for a big screen, so the stories jumped up when they arrived. On a phone the placeholder now matches the real page, so nothing moves.

### Features

* **nav:** add a back-to-top button at the bottom of long pages ([fbb6808](https://github.com/fr4d96/KakiNotes/commit/fbb6808e365961be6153159a5a1b44bb133a4c23))
* **stories:** swipe each story's photos on the Stories tab ([765e3dd](https://github.com/fr4d96/KakiNotes/commit/765e3dd12a95d9c62a28c033b5acd5da042666f5))


### Bug Fixes

* **stories:** stop the Stories page jumping as it loads on a phone ([411ea94](https://github.com/fr4d96/KakiNotes/commit/411ea947304d3662902bcbcac7994289d09f421d))

## [3.4.0](https://github.com/fr4d96/KakiNotes/compare/v3.3.0...v3.4.0) (2026-11-15)


### Folders is now its own tab

#### For contributors

- **The Journey tab is now Folders.** Tapping the third tab at the bottom of the screen opens your story folders: each main story with its sub stories.
- **See a trip's journey from its folder.** Every folder has a journey icon on the right. Tap it to see that trip on the map, where you can pin each story. The back arrow takes you straight back to your folders.
- **One place for journeys.** The separate journey list, and its shortcut on My Stories, are gone. Old links to it now open your folders. A published story that isn't in any folder can't be pinned on the map for now.
- **Smoother loading on phones.** While Folders loads, you now see a placeholder shaped like your folder list. The loading placeholders on other My Stories pages no longer spill past the edge of a phone screen.

### Features

* **folders:** make Folders the tab, with a journey icon per folder ([ecc9677](https://github.com/fr4d96/KakiNotes/commit/ecc96778ddf878eb346a5977fa2688841743ac58))


### Bug Fixes

* **loading:** keep contributor skeletons inside a phone screen ([a39d3cf](https://github.com/fr4d96/KakiNotes/commit/a39d3cf0f74881479faeb40d0c70dd7c8132e972))

## [3.3.0](https://github.com/fr4d96/KakiNotes/compare/v3.2.0...v3.3.0) (2026-11-15)


### Browse photos from the home page, and a tidier story editor

#### For readers

- **Swipe through a story's photos right on the home page.** "Latest stories" is now a list you scroll down, and each story card's photo can be swiped sideways to see up to 10 of its photos, with dots showing where you are. On a computer, arrows appear when you hover over the photo. Tapping a card still opens the story.

#### For contributors

- **Writing ideas are now tucked behind a light bulb.** The "Not sure where to start?" box no longer shows up by default. Tap the light bulb next to "Your story" whenever you'd like an idea, and tap it again (or press "Hide") to put it away. The small "The writing itself" line under the heading is gone.
- **Adding photos looks calmer.** The upload box is now one small row: "Add photos" and the limits. Photos you're adding appear at the end of your photo grid instead of in a separate row that pushed everything down.
- **Each photo leaves the queue as soon as it's done.** Finished photos appear in your grid straight away, and the next one starts at once. If a photo can't be added, it's removed right away and a message tells you why.

### Features

* **editor:** open writing prompts from a light bulb ([7237428](https://github.com/fr4d96/KakiNotes/commit/72374280e688749493ceefdfe85ac96d659fd5e3))
* **home:** swipe a story's photos right on its home card ([216ae85](https://github.com/fr4d96/KakiNotes/commit/216ae85c349d4e6beea171144f23f29a64eab01d))
* **photos:** queue uploads inside the photo grid and slim the drop box ([e2daf91](https://github.com/fr4d96/KakiNotes/commit/e2daf91d66165f582d260d2abddf3410965d24b8))

## [3.2.0](https://github.com/fr4d96/KakiNotes/compare/v3.1.1...v3.2.0) (2026-11-13)


### Adding photos is easier to follow

#### For contributors

- **Every photo you pick now shows up in a row straight away.** Before, photos appeared one at a time as each upload started, with "Uploading…" or "Processing…" written under them. Now the whole selection appears at once as small thumbnails, and they upload one by one. The photo currently uploading has a spinner on it, and the ones still waiting are dimmed. Each finished photo moves down into your photo grid.
- **A photo that can't be added is easy to spot.** It gets a red border, with the reason written underneath.
- **Picking more photos mid-upload no longer doubles up.** New photos wait for the current batch to finish, so only one photo uploads at a time.

### Features

* **photos:** show picked photos in one row, uploading one at a time ([df18cd6](https://github.com/fr4d96/KakiNotes/commit/df18cd6a71053d0d77f841abdce7a849764dc976))

## [3.1.1](https://github.com/fr4d96/KakiNotes/compare/v3.1.0...v3.1.1) (2026-11-13)


### Photos load more smoothly everywhere

- **Every photo now shows the same gentle loading effect.** Before, only the My Stories page had it. Elsewhere, photos popped in suddenly. Now, while a photo is downloading, its spot shows a soft shimmer, and the photo then fades into focus. You'll see this on the home page ("Latest stories" and "Browse by place"), in story lists and search results, on the smaller story cards at the bottom of a story, in My Photos, and on the photo tiles in the story editor.

### Bug Fixes

* **images:** use the shared loading sheen for every photo ([e7fbd42](https://github.com/fr4d96/KakiNotes/commit/e7fbd42053841668bb733fc20c25c0c8bb6402ee))

## [3.1.0](https://github.com/fr4d96/KakiNotes/compare/v3.0.0...v3.1.0) (2026-11-13)


### Your Google Drive, finished off

#### For contributors

- **Stories you start from a PDF now keep their pages in your Google Drive too.** Before, the page images from a PDF import were still stored on Kakinotes even with Drive connected. Now they go to your Drive like every other photo. Stories an editor imports for you are unchanged.
- **"Delete Kakinotes' old copies" now actually finishes.** After moving a lot of photos to Drive, the button used to say "Moved 0 of 0" and quietly delete only a couple of dozen copies each time you pressed it. It now shows "Deleting old copies… X of Y", keeps going until they're all gone, and tells you how many it deleted. If any can't be deleted yet, it says how many so you can try again later.

#### For everyone

- The browser tab on the home page now simply reads "Kakinotes".

### Features

* **media:** store a contributor's PDF-import pages in their Google Drive ([ee22b3e](https://github.com/fr4d96/KakiNotes/commit/ee22b3edd058ddadbdb33e250c443fffe7f94b29))


### Bug Fixes

* **drive:** "Delete Kakinotes' old copies" clears a large backlog ([89a18b6](https://github.com/fr4d96/KakiNotes/commit/89a18b6e4c6153019936735a88b61bd4f452ad1a))
* show "Kakinotes" as the homepage tab title ([682602f](https://github.com/fr4d96/KakiNotes/commit/682602f525a1ace45c9582b96dcf7ce80c1f4213))

## [3.0.0](https://github.com/fr4d96/KakiNotes/compare/v2.1.3...v3.0.0) (2026-11-13)


### Your photos now live in your own Google Drive

This is a major release because it changes what every contributor has to do before using Kakinotes.

#### For contributors

- **Connecting Google Drive is now required.** The first time you sign in after this update, you'll see a short "Connect your Google Drive" step before anything else. Connect once and you're through; you won't be asked again unless you disconnect.
- **Your new photos go only to your Drive.** Each photo you add to a story is cleaned up (location and camera details removed) and saved in a Kakinotes folder in your own Drive, with a full-quality copy kept there just for you. Kakinotes doesn't store a copy itself.
- **Kakinotes can only see what it creates.** The connection lets Kakinotes open only the files it saves to your Drive, never anything else you keep there.
- **If connecting doesn't work**, the step now tells you why (you cancelled, or something went wrong) and lets you try again straight away.
- **Disconnecting** is still possible from Account → Google Drive, but you'll be asked to connect a Drive again before you can keep using Kakinotes.
- Photos you uploaded before this update stay where they are. You can still move them to your Drive from Account → Google Drive.

#### For editors, moderators and admins

- Nothing changes. Staff accounts aren't asked to connect Drive, and editorial imports keep working as before.

#### Behind the scenes

- The database itself now refuses to store a contributor's own photos on Kakinotes' servers without a Drive connection, so storage can't fill up again the way it did this week.

### ⚠ BREAKING CHANGES

* contributors without a Google Drive connection can no longer use the contributor area or upload photos until they connect.

### Features

* require Google Drive for every contributor ([225c12e](https://github.com/fr4d96/KakiNotes/commit/225c12e51fa9f5ac9338eb6846cd014018ac1d8f))

## [2.1.3](https://github.com/fr4d96/KakiNotes/compare/v2.1.2...v2.1.3) (2026-10-31)

### Affirmation notes

**A warmer prompt in the note box.** When someone opens your link, the empty note box now says "Leave a memorable message" instead of "What would you like them to know?". The Chinese version says the same thing.



### Bug Fixes

* note box placeholder reads "Leave a memorable message" ([a91a314](https://github.com/fr4d96/KakiNotes/commit/a91a314ecd2381d61f8a2573edc6cd17fe9d3315))

## [2.1.2](https://github.com/fr4d96/KakiNotes/compare/v2.1.1...v2.1.2) (2026-10-31)

### Affirmation notes

**A simpler page for the people writing to you.** When someone opens your link, they now see only your link's name, a box for their note and an optional box for their name. Nothing else is on the page.

**No menus or site links.** The Kakinotes header, footer and bottom tabs are gone from this page, so friends can't wander off before they send their note.

**Less text.** The "Leave a note for…" heading and the extra explanations are gone. The name you gave the link (like "Thrillzone Buddies") is now the page's title.

**Your links still work.** The address of each link hasn't changed, so anything you've already shared opens the new page.



### Bug Fixes

* note-writing page shows only the link name and the form ([b538442](https://github.com/fr4d96/KakiNotes/commit/b5384429421303b223506b9bf004c2be7ddbdb10))

## [2.1.1](https://github.com/fr4d96/KakiNotes/compare/v2.1.0...v2.1.1) (2026-10-31)

### Affirmation notes

**Shared links now open.** In 2.1.0, a link copied from the Affirmation notes page sent people to an old copy of the site, which said the page didn't exist. Copied links now open on the site you're using, so friends land straight on the page where they write their note.

**Links you already made still work.** Nothing about your existing links has changed. Copy them again from Affirmation notes to get the working address, and send that instead.



### Bug Fixes

* affirmation share links open on the current site ([59aee6f](https://github.com/fr4d96/KakiNotes/commit/59aee6f56ebea11cbf9d9a600346cdafd1b3c2dd))

## [2.1.0](https://github.com/fr4d96/KakiNotes/compare/v2.0.0...v2.1.0) (2026-10-31)

### Affirmation notes

**Collect kind words from the people who know you.** Contributors have a new page, Affirmation notes, in the account menu. Make a link, send it to friends, family or people you travelled with, and they can leave you a short note.

**No account needed to write.** Anyone with your link can open it, write up to 1,000 characters, add their name if they want to, and send it.

**Only you can read them.** Notes land in "Notes for you" on the same page. They are never shown on the site, never listed in search engines and never seen by other readers. You can delete any note.

**You stay in control of your links.** Give each link a name (like "Family chat"), copy or share it from your phone, switch it off when you're done collecting, or delete it. You can have up to 20 links.

**Protected against spam.** Each link and each person can only send a limited number of notes per hour, so one link can't be used to flood your inbox.



### Features

* affirmation notes — share a link, collect private notes ([55c04fa](https://github.com/fr4d96/KakiNotes/commit/55c04fa0138ac29da491aff5f84f5b31f34dfe52))

## [2.0.0](https://github.com/fr4d96/KakiNotes/compare/v1.17.0...v2.0.0) (2026-10-31)

### A new home page

**Shorter, and easier to find your way.** The home page has been rebuilt for phones. It is now less than half as long, with far less to read, and real stories show up on the very first screen.

**Search straight away.** There's a search box at the top. Type a place, a job or a year, and you go straight to the stories that match.

**Swipe through the latest stories.** The newest stories sit in a row you can swipe sideways. Tap anywhere on a card to read it, or tap "See all" for the full list.

**Browse by place.** Photo tiles show the regions people have written about. Tap one to see every story from that region.

**Less to read.** The reasons you can trust what you read are now three short lines. The "Not sure where to start?" quiz is folded into one row; tap it to answer the five questions.

**Removed from the home page.** The draggable stack of featured stories and the long numbered list with filters and pages are gone. The Stories tab still has every story, with search and filters.

### A smaller footer on phones

At the bottom of the home page, phones now show only the note that Kakinotes isn't advice, one row of links (About, Privacy, Terms, Guidelines, Copyright & Removal) and the copyright line. On a computer, the footer is unchanged.



### Features

* **home:** shorter app-style home page and slim phone footer ([759de6c](https://github.com/fr4d96/KakiNotes/commit/759de6c77d60133716bc6ef96cf02702aca2ec2e))


### Miscellaneous Chores

* release 2.0.0 ([8c5da78](https://github.com/fr4d96/KakiNotes/commit/8c5da7813d12a59421741710028a9fab08411564))

## [1.17.0](https://github.com/fr4d96/KakiNotes/compare/v1.16.0...v1.17.0) (2026-10-30)

### Finding stories

**Search as you type.** On the Stories page, results now update while you type. There's no need to press Enter or tap Apply, and any filters you've chosen stay on. While new results load, the search icon turns into a small spinner.

**Search by keywords.** You no longer need a story's exact words. Type a few keywords in any order, and you'll get every story that mentions all of them, in its title, summary, story text, tags or places. Part of a word is enough: "kiw" finds "Kiwi", and "supermarket" also finds "Supermarkets". A search like "cheap food" now finds stories that talk about both, even when those words aren't in the title.

### Fixes

**Pull to refresh really refreshes.** In the home-screen app, pulling down at the top of a page now reloads it completely, so you always see the latest stories and changes. Before, it often looked like nothing happened. The launch screen doesn't flash up during the reload.

**Story photos on the home page.** On a phone, the list of stories on the home page now shows each story's cover photo beside its title. Stories without a photo show the Kakinotes sketch instead of an empty space.



### Features

* **search:** keyword search across story text, tags and places ([357e3b5](https://github.com/fr4d96/KakiNotes/commit/357e3b5099dcce37c82c3ac7cb5c9b148f394796))
* **stories:** search as you type ([0202c39](https://github.com/fr4d96/KakiNotes/commit/0202c39dc506937c4f2c3c88dc7615803b10ca2e))


### Bug Fixes

* **home:** show story covers in the record on phones ([1aed9eb](https://github.com/fr4d96/KakiNotes/commit/1aed9eb125395417abfda58087de8105beb01360))
* **mobile:** pull to refresh reloads the page ([cada3e6](https://github.com/fr4d96/KakiNotes/commit/cada3e66b53002858c2948a638131f7ac0c62687))

## [1.16.0](https://github.com/fr4d96/KakiNotes/compare/v1.15.0...v1.16.0) (2026-10-30)

### Kakinotes on your iPhone feels more like an app

These changes are for Kakinotes added to your home screen. Kakinotes in a Safari tab works as before.

**A proper launch screen.** Opening Kakinotes from your home screen no longer shows a blank screen while it starts. You see the Kakinotes icon in the middle of the screen, in light or dark to match your phone. If loading takes a moment, a thin loading bar appears under the icon, and the screen fades away as soon as the app is ready. If you added Kakinotes to your home screen before this update, remove it and add it again from Safari to get the launch screen.

**Pull down to refresh.** At the top of any page, pull down until the refresh circle fills, then let go to load the latest stories and changes. A gentle pull just springs back. Pulling on a map, a photo or while typing won't trigger it.

**No accidental zooming.** Pinching with two fingers or double-tapping no longer zooms the whole page, so the app stays put like other apps on your phone. The journey map still zooms with two fingers. If you need things bigger, your iPhone's own Zoom (Settings, then Accessibility, then Zoom) still works.

### Fixes

**Journey map buttons work on every journey.** On a journey with a single pin on the map, the zoom in, zoom out and re-centre buttons did nothing. They now work, both on your own journey pages and on a contributor's profile.



### Features

* **mobile:** launch splash, pull to refresh, no page pinch-zoom in the app ([876c933](https://github.com/fr4d96/KakiNotes/commit/876c93333c153433dcfce51bc1d63d8ceda06fad))


### Bug Fixes

* **journey:** zoom and re-centre work on a one-pin map ([bead368](https://github.com/fr4d96/KakiNotes/commit/bead368507a136addde3e8eb1ef0cdf5998d40b5))

## [1.15.0](https://github.com/fr4d96/KakiNotes/compare/v1.14.0...v1.15.0) (2026-10-30)

### Smoother on your phone

**Scrolling no longer lights up stories.** Scrolling through Stories or My Stories used to flash each story as your thumb passed over it, as if you had tapped it. Stories now only react when you actually tap them on a phone. On a computer they still highlight as your mouse moves over them.

**Scrolling doesn't get stuck on photos.** Swiping up or down over a story's photos now scrolls the page, instead of catching on the photos and stopping.

**Every button reacts when you tap it.** Buttons give a quick little bounce when tapped, so you know your tap registered, even on a fast tap. If you've asked your device to reduce motion, they fade slightly instead.

**More room at the top of pages.** Pages whose name is shown in the top bar no longer leave an empty gap above their content.

### Getting around

**A back arrow, like other apps.** The "Back to …" text links are gone. Pages you open from somewhere else now have a ← arrow at the top left, beside the page name. Stories have one too, whether you're reading, editing or previewing. It takes you back to wherever you came from: My Stories, the Stories list, a profile or a folder. If you opened the story from a link, it takes you to My Stories (or to Stories for a published story).

**Journey is now a tab.** When you're signed in, the bottom bar's third tab opens your journey map instead of Contributors. Contributors is now at the top of your account menu. Visitors who aren't signed in still see Contributors in the tab bar.

### What's new for contributors

**Story folders work by tapping.** Tap "New folder", pick the main story, then tick its sub stories and save. Dragging is gone, so it now works on a phone too. Each folder shows its main story first and then its sub stories, each with a link to open it. A folder you open again starts with its current sub stories ticked, so you can untick any you want to take out. Drafts no longer fill the page; they're summed up in one line.

**A clearer journey map.** The Journey map lists only your published stories, each main story with its sub stories underneath and a count of how many are pinned. Tap one to open that journey on its own page, with its map at the top and each story ready to pin. "Add place / Change place / Remove" now read "Pin on map / Move pin / Remove pin". Long story names no longer get cut down to a few letters.

**My Photos starts tidy.** Each story is one row showing its cover and how many photos it has. Tap a row to see that story's photos, and opening another story closes the first. Photos only load when you open their story.

**Less clutter on your story's preview.** On a published story, "Download a copy" is now a small download button next to "Edit this story", instead of taking up a row of its own.

**Import from PDF has a back arrow** to take you back to New Story.



### Features

* **journey:** list published journeys, a page per journey, clearer pin wording ([966ec76](https://github.com/fr4d96/KakiNotes/commit/966ec760ea3a54677e6f6993b4ba7572a9affdd2))
* **my-photos:** stories start collapsed, one open at a time ([d7f224d](https://github.com/fr4d96/KakiNotes/commit/d7f224d464498c876c4a2e76d91039f95edcaf98))
* **my-stories:** tap-first story folders and arrow back navigation ([ce8af67](https://github.com/fr4d96/KakiNotes/commit/ce8af67bd6705aaec59c043d6518a0f17fb7dad7))
* **nav:** back arrow on story pages and PDF import, Journey tab ([aec1389](https://github.com/fr4d96/KakiNotes/commit/aec1389c8a46cada7d680bf249eaa037afa9ee25))
* **ui:** spring-back pulse on every button tap ([5da2f8c](https://github.com/fr4d96/KakiNotes/commit/5da2f8c2ae50df777e0551572b4b6bf3c9ea6abf))


### Bug Fixes

* **mobile:** reclaim space at the top of pages and on story rows ([dcbd35a](https://github.com/fr4d96/KakiNotes/commit/dcbd35a614cc9f2ce7ed7111dd916d0e06337f31))
* **mobile:** stop scroll from highlighting stories and sticking on photos ([6681a1c](https://github.com/fr4d96/KakiNotes/commit/6681a1c1c196ecd63af2377b2e5a988c97f89c4e))

## [1.14.0](https://github.com/fr4d96/KakiNotes/compare/v1.13.0...v1.14.0) (2026-10-30)

### Photos in stories

**Swipe through a story's photos.** A story's photos now sit in one frame you swipe through, like a post on Instagram. A counter in the corner shows where you are ("2/5"), and dots underneath light up as you go. Photos an author placed back to back in the story text are grouped the same way. A single photo in the text stays exactly where and how big the author put it.

**Tap a photo to see it full screen.** The photo grows out of the page to fill the screen, and shrinks back into place when you close it. Swipe left or right to move between photos, and drag a photo down to close it. On a computer, use the arrow buttons or the arrow keys. If you've asked your device to reduce motion, photos open and close without the zoom.

**Photos load more gently.** Instead of a spinning wheel, each photo's space shows a soft shimmer until the photo has fully arrived, then the photo fades into place.

### What's new for contributors

**Covers fill your My Stories list.** In the list view, each story's cover photo now runs down the whole left side of its row instead of sitting as a small thumbnail in the corner.

### Easier to use

**The footer is only on the home page.** Other pages now end with their own content instead of a long block of links, and the tab bar and top bar handle getting around. Privacy, Terms, Guidelines and Copyright & Removal are linked from the home page footer.



### Features

* **layout:** show the site footer on the home page only ([803a777](https://github.com/fr4d96/KakiNotes/commit/803a77716fb63b302bc2e0471c6abd11aaa528bb))
* **stories:** covers fill My Stories rows; photos load with a sheen ([0550e17](https://github.com/fr4d96/KakiNotes/commit/0550e17b36324bc62ef394b833fe75beb12f561b))
* **stories:** Instagram-style photo carousel and a Photos-style viewer ([4a5d858](https://github.com/fr4d96/KakiNotes/commit/4a5d858aa0da43fce1c546f7d5958a49a5d80596))

## [1.13.0](https://github.com/fr4d96/KakiNotes/compare/v1.12.0...v1.13.0) (2026-10-30)

### Kakinotes on your iPhone

**Add Kakinotes to your home screen.** In Safari, tap Share, then "Add to Home Screen". Kakinotes gets its own icon and opens full screen like an app, without Safari's address bar. You'll need to sign in once inside the home-screen app, because iPhone keeps its sign-ins separate from Safari's.

**A tab bar at the bottom.** On a phone, Home, Stories, Contributors and My Stories (or Sign in) are always one tap away at the bottom of the screen. Tap the tab you're already on to jump back to the top. The bar tucks itself away while you're writing a story or typing, so it never sits on top of the keyboard.

**Pages move like an app.** Opening a story slides it in from the right, and going back slides it the other way. Switching tabs fades between them. If you've asked your phone to reduce motion, pages just fade quickly instead.

**The page you're on is named at the top.** On a phone, the top bar now shows where you are, such as "Stories" or "My Stories", next to the Kakinotes logo. Pages no longer repeat that as a big heading, which leaves more room for the stories themselves. Story pages and contributor profiles keep their big titles.

**Menus and filters slide up from the bottom.** On a phone, the menu, your account menu and the story filters open as panels from the bottom of the screen. Swipe one down, tap outside it or tap × to close it.

### What's new for contributors

**My Stories fits your phone.** Your stories now start on the first screen instead of below a stack of buttons. New Story is the green + button, and story folders, journey map, My Photos and Import are small icons in one row, with nothing to scroll sideways. Region, destination and tag filters are behind the filter button, which shows how many filters are on, and "Show N stories" closes them.

### Easier to use on a phone

**Bigger tap targets.** Buttons, links, step dots in the story editor, journey map pins and download buttons are now easier to hit with a thumb, mostly without looking any bigger. Buttons respond when you press them.

**Nothing hides under the notch.** The top bar, the editor's step bar and the bottom tab bar keep clear of the camera cut-out and the home bar on newer iPhones.

### Good to know

**No offline mode, on purpose.** The home-screen app always loads fresh from Kakinotes. It never saves pages or photos on your phone, so a story that has been taken down or isn't public yet can't reappear from a stored copy.



### Features

* **mobile:** installable iPhone web app with native-feel navigation ([d0096f3](https://github.com/fr4d96/KakiNotes/commit/d0096f393f4f0d4695b5b4fb36a709c288e92d14))
* **mobile:** page titles in the phone header and a compact My Stories ([cf1f784](https://github.com/fr4d96/KakiNotes/commit/cf1f78424e9af18873769060f48dd587251dc8d4))

## [1.12.0](https://github.com/fr4d96/KakiNotes/compare/v1.11.0...v1.12.0) (2026-10-29)

### What's new for readers

**Journey maps now belong to the writer, not one story.** A contributor's profile has a new Journey tab showing their whole trip around New Zealand. Each pin is a place they wrote about. The campervan drives from place to place in trip order, and tapping a pin shows the place, the story's title and a "Read this story" link. The tab only appears once a contributor has pinned at least one story.

**Places inside a place.** Some pins have a "+2 places" badge: those are the writer's shorter stories filed under a main story. Tap the pin and the map zooms in to show them, each with its own link. Tap "Back to whole journey" to zoom out.

**From a story to the map.** A story that's on its writer's journey now has a "See this on …'s journey" link. The small map at the bottom of individual stories is gone.

### What's new for contributors

**A Journey map page in My Stories.** Find it next to Story folders. For each of your published New Zealand stories, choose a place: tap the map, use "Choose the middle of the map", or paste a Google Maps link, then give the place a name. Stories you've filed under a main story in Story folders appear inside that story's pin automatically. Changes show on your profile straight away, and you can remove a pin at any time.

**The journey section has left the story editor.** You no longer add stops while editing a story; the Journey map page replaces it.

### Privacy

**Your original photo files are no longer kept.** When you upload a photo, Kakinotes makes a cleaned-up copy with location and camera details removed, and that copy is the only one anyone ever sees. The original file is now deleted as soon as the cleaned-up copy is ready. If a photo fails to process, its original is kept for 30 days so it can be repaired, then deleted.

### Good to know

**Pins are approximate.** A pin's position is rounded to about 1 km and must be inside New Zealand. Readers only see the place name you give it. The journey map is for New Zealand stories only.



### Features

* **journey:** contributor journey map, one pin per story ([1a6bdc3](https://github.com/fr4d96/KakiNotes/commit/1a6bdc37c9d36a159b141d53f7ccf78e5081a7bd))
* **media:** delete raw story-image originals after processing ([b341342](https://github.com/fr4d96/KakiNotes/commit/b341342448f148024036450e2db6b1e12c13a5e5))
* **media:** delete raw story-image originals after processing ([d544d8e](https://github.com/fr4d96/KakiNotes/commit/d544d8efea0afea353185a62da3506e21f94a391))

## [1.11.0](https://github.com/fr4d96/KakiNotes/compare/v1.10.0...v1.11.0) (2026-10-29)

### What's new for readers

**A China section.** Kakinotes now has first-person travel stories from China, alongside the New Zealand Working Holiday stories. Use the NZ | China switch on the home page, or go straight to /cn. The China section has its own stories, contributors, costs and about pages, in English and Chinese.

**New Zealand is unchanged.** All New Zealand pages and links work exactly as before. The China section is general travel stories, not Working Holiday Visa stories.

### What's new for contributors

**Choose your story's country.** The Places step in the story editor now starts with a Country choice. The regions, towns and place search all follow the country you pick. You can change the country until the story is first published; after that it stays fixed.

**Type in any place.** "Add a location manually" now lets you type a region or area (and, if you like, a town or place) instead of picking from a list, so you can add places that aren't listed.

**PDF imports know the country too.** Starting a story from a PDF, from either the New Zealand or the China section, records the right country.

### Good to know

**The journey map is New Zealand only.** It draws a map of New Zealand, so it's offered on New Zealand stories and doesn't appear on China stories.




### Features

* **china:** China travel-stories section under /cn ([d6d7b53](https://github.com/fr4d96/KakiNotes/commit/d6d7b53200fb6f05978f92e0dbfba86804179db2))

## [1.10.0](https://github.com/fr4d96/KakiNotes/compare/v1.9.0...v1.10.0) (2026-10-29)

### What's new for readers

**A journey map on stories.** Stories can now show an illustrated map of New Zealand with the route the writer travelled. A little campervan drives from stop to stop (and takes the ferry across Cook Strait), and a timeline beside the map follows along. Press Pause or Play at any time, or tap a stop to jump straight to it.

**Places inside a stop.** Some stops have a "+3 places" badge. Tap one and the map zooms in to show the smaller places the writer visited there, like Arrowtown and Glenorchy inside Queenstown. Tap "Back to whole journey" (or press Esc) to zoom out again.

**Zoom and look around.** Use the + and − buttons, pinch on a phone, or hold Ctrl/⌘ while scrolling to zoom. Drag to look around, and use the re-centre button to follow the van again. The map also works in dark mode.

**Jump to that part of the story.** If the writer linked a stop to a section of their story, "Read this part" takes you straight there.

### What's new for contributors

**Add your journey in the story editor.** Tap the map to drop a pin, or paste a Google Maps link and the pin is placed for you. Give each stop a name and, if you like, link it to one of your story's headings. You can have up to 12 main stops, with up to 8 places inside each one.

**Group places under a main stop.** Use "Part of" on a stop, or tap a main stop's pin and choose "Add places inside", to keep busy areas tidy. Readers only see those places when they open the main stop.

**Easy to fix mistakes.** Tap a pin to remove or rename it, and Undo brings back anything you removed by accident.

### Good to know

**Your exact location is never shown.** Pins are rounded to about 1 km, must be inside New Zealand, and readers only ever see the place names you type, never coordinates.

**Reviewed with your story.** The journey map is part of your story, so changes to it go live once that version of your story is approved, like any other edit.




### Features

* **stories:** journey map with main stops and places inside ([1d3679f](https://github.com/fr4d96/KakiNotes/commit/1d3679fe7f6dc7db30e476291574aacee880805f))

## [1.9.0](https://github.com/fr4d96/KakiNotes/compare/v1.8.0...v1.9.0) (2026-10-21)


### What's new for contributors

**Story folders.** You can now group your published stories into folders. A main story works like a folder, and you can file other stories under it as its sub stories. Go to My Stories and choose "Open story folders" to organise them.

**Drag a story into a folder.** Drag a story onto a main story to file it there. On a phone, press and hold the story first, then drag. Every story also has a "Move to" menu that does the same thing without dragging, and you can take a story out of its folder at any time.

**Readers see them together.** A main story's page now lists its sub stories under "More in this story", and each sub story shows "Part of" with a link back to its main story.

### Good to know

**One level, published stories only.** A sub story can't have its own sub stories, and only published stories can go into a folder. Drafts and private stories show up greyed out until you publish them. Changes show on your public pages straight away, with no review.

**Your existing links carried over.** Stories you had linked before have become a folder under the story they were linked to most.

**Story pages are working again.** Since 13 October, some public story pages showed "Something went wrong" instead of the story. That's fixed in this release.



### Features

* **stories:** story folders page for main and sub stories ([538ab5b](https://github.com/fr4d96/KakiNotes/commit/538ab5b88e11b4858c3d391237c7b57aa4b262e2))

## [1.8.0](https://github.com/fr4d96/KakiNotes/compare/v1.7.0...v1.8.0) (2026-10-12)

### What's new for contributors

**Keep your photos in full quality.** If you've connected Google Drive, every new photo you upload is now saved twice in your Drive: the version readers see on Kakinotes, and a full-size copy at the photo's original resolution. The full-size copies go in a "Full quality" folder inside each story's folder, numbered to match the others.

**Download them from My Photos.** Photos with a full-size copy are marked "Full quality", and their Download button gives you the full-size version.

**Private to you.** Only you can download a full-size copy. Readers, editors and moderators only ever see the regular version. Location and camera details are removed from both copies.

### Good to know

**Only for Google Drive, and only for new photos.** Photos stored on Kakinotes keep the regular size; connect Google Drive in Account settings to start keeping full-size copies. Photos uploaded before this release don't have a full-size copy, because the original files weren't kept.



### Features

* **drive:** keep a full-quality copy of each new Drive photo ([7900c08](https://github.com/fr4d96/KakiNotes/commit/7900c08d960cc331fef2fe27507a561a6d48774f))

## [1.7.0](https://github.com/fr4d96/KakiNotes/compare/v1.6.0...v1.7.0) (2026-10-11)

### What's new for contributors

**All your photos in one place.** A new My Photos page shows every photo on your stories, grouped by story, whatever state each story is in: drafts, stories waiting for review, published and private ones. Find it in the menu under your profile picture, or with the My Photos button on My Stories.

**Download any photo.** Each photo has its own Download button that saves it to your device. You always get the same cleaned copy readers see, with location and camera details removed.

**See where each photo is kept.** Every photo says whether it's stored on Kakinotes or in your Google Drive. If you've disconnected Google Drive, photos kept there show a "Reconnect Google Drive" link instead.

### Good to know

**One photo at a time for now.** There's no "download everything as one file" option yet.



### Features

* **photos:** My Photos page with a download per photo ([a2f75ba](https://github.com/fr4d96/KakiNotes/commit/a2f75ba8bfe0dbd91c9bc75f65274164efdfe1fd))

## [1.6.0](https://github.com/fr4d96/KakiNotes/compare/v1.5.0...v1.6.0) (2026-10-09)

### What's new for contributors

**A tidier photo grid.** In the Photos step of the story editor, each photo's Details button now sits on the photo itself instead of underneath it, so the grid is more compact and you see more of your photos at once.

**Details when you need it.** On a computer, move your mouse over a photo and its Details button appears. On a phone or tablet it's always shown, since there's no mouse to hover with. If you move around with the keyboard, it shows as soon as you reach it.

**See at a glance which photos you can enlarge.** A small magnifier icon in the top-right corner of each photo is a reminder that you can tap or click any photo to see it large.



### Features

* **editor:** Details on the photo on hover, zoom icon always shown ([8352324](https://github.com/fr4d96/KakiNotes/commit/835232415f556cdb759c7df9115acab017c350ae))

## [1.5.0](https://github.com/fr4d96/KakiNotes/compare/v1.4.1...v1.5.0) (2026-10-08)

### What's new for contributors

**Drag your photos into the order you want.** In the Photos step of the story editor, pick up a photo and drop it where it should go. The other photos make room as you move it, and the new order saves on its own.

**Works on your phone too.** Press and hold a photo for a moment, then drag it. A quick swipe still scrolls the page as normal, so you won't move a photo by accident.

**Tapping still opens the photo.** A plain click or tap shows the photo large, just as before. The "Move earlier" and "Move later" buttons under Details are still there if you'd rather use those, or use a keyboard.



### Features

* **editor:** drag photos to reorder them ([3f0c4ed](https://github.com/fr4d96/KakiNotes/commit/3f0c4ed042e0ff14a31e614d05073ea1232711e2))

## [1.4.1](https://github.com/fr4d96/KakiNotes/compare/v1.4.0...v1.4.1) (2026-10-08)

### Fixed

**Choose which Google account to connect.** When you press "Connect Google Drive", Google now always asks which account to use, and lets you add another one. Before, if your browser was signed in to a single Google account, Kakinotes connected that one without asking.

### Good to know

**Switching to a different Google account.** Disconnect first from Account → Google Drive, then connect again and pick the other account. Photos already stored in the first account's Drive stop showing on your stories after you switch, because Kakinotes doesn't keep a copy of them.



### Bug Fixes

* **drive:** always show Google's account chooser when connecting ([862e9fb](https://github.com/fr4d96/KakiNotes/commit/862e9fbe73f06affc40f9ef34130a9f6c6600bb4))

## [1.4.0](https://github.com/fr4d96/KakiNotes/compare/v1.3.0...v1.4.0) (2026-10-08)

### What's new for contributors

**Move your older photos into your Google Drive.** If you connected Google Drive, the Google Drive tab in Account settings now shows a "Move photos to Drive" button for any photos you uploaded before you connected. Press it and Kakinotes moves them into your Drive one by one, into the same tidy per-story folders as your new photos. A progress bar shows how far along it is.

**Your stories keep working while it moves.** Readers never see a broken or missing photo on a published story, before, during or after the move. Once a photo is safely in your Drive, and Kakinotes has checked the copy matches exactly, Kakinotes deletes its own copy, including the original you first uploaded.

**Stop and pick up later.** You can stop after the current photo, or just close the page. Nothing is half-moved: every photo is either still on Kakinotes or fully in your Drive. Press the button again to carry on. If a photo can't be moved, for example because its story is being published at that moment, you'll see which story it belongs to and why, and it stays safely on Kakinotes.

### Fixed

**Photos stored in Google Drive now show to readers.** On published stories, photos kept in a contributor's Google Drive could appear as a broken image to anyone who wasn't signed in. They now show for everyone. This fix was already live before this release.

### Good to know

**Moving is your choice, and it's one-way for now.** Nothing moves unless you press the button. Once a photo is in your Drive, Kakinotes no longer keeps a copy, so keep it in your Drive to keep it showing. Photos in stories an editor imported for you stay on Kakinotes.

**Published photos are tidied up a little later.** Kakinotes keeps its old copy of a published photo for 5 minutes after the move, so no reader ever catches a gap. It's deleted the next time you press the button.



### Features

* **drive:** move existing photos to Google Drive ([9ea199d](https://github.com/fr4d96/KakiNotes/commit/9ea199dbbcf2cc2bd307013d7c6acefbcad7865f))


### Bug Fixes

* **drive:** serve published Drive photos to readers ([9b19540](https://github.com/fr4d96/KakiNotes/commit/9b19540d81e22475d313b12ac99d9f5e34ad2daf))

## [1.3.0](https://github.com/fr4d96/KakiNotes/compare/v1.2.0...v1.3.0) (2026-10-07)

### What's new for contributors

**Keep your story photos in your own Google Drive.** In Account settings there's a new Google Drive tab. Connect your Google account, and from then on any photo you add to one of your own stories is saved in your Google Drive instead of on Kakinotes. Kakinotes only asks for access to the files it creates itself. It can't see anything else in your Drive.

**Your photos are cleaned before they're saved.** Location and camera details are removed from every photo before it lands in your Drive. The original you uploaded is deleted straight after, not left in your Drive's bin.

**Tidy folders, one per story.** Photos go into a "Kakinotes" folder in your Drive, with a folder for each story named after its title, and the photos numbered 01, 02, 03 in the same order as in your story. Rename the story and its folder follows. Reorder or remove photos and the numbers follow too.

**Nothing changes if you don't connect.** Connecting is optional. If you don't, your photos are stored exactly as before. Your published stories look the same either way, and readers never see a Google Drive link.

**You can disconnect at any time** from the same tab. Kakinotes also cancels its access on Google's side.

### Good to know

**Google Drive is in early testing.** For now only a small group of invited test accounts can connect. Everyone else will see a message from Google saying access is blocked. It will open up to everyone later.

**Photos in Drive belong to you.** If you delete or move a story's photo in your Drive, or disconnect, that photo can stop showing on your story. Kakinotes doesn't keep a backup copy.



### Features

* **drive:** connect and disconnect Google Drive from Account settings ([d5ffcb6](https://github.com/fr4d96/KakiNotes/commit/d5ffcb6418ec370976322c4958b59d39666c1add))
* **drive:** store a contributor's photos in their own Google Drive ([acabcb8](https://github.com/fr4d96/KakiNotes/commit/acabcb89c0a2dc7335456d4c6e4819764d9e896a))

## [1.2.0](https://github.com/fr4d96/KakiNotes/compare/v1.1.0...v1.2.0) (2026-10-03)

### What's new for everyone

**Stories can belong together.** A writer can now group their stories, for example "Fergburger" and "Rata" under a bigger story called "Food in Queenstown". At the end of the main story you'll see a "More in this story" section with a small card for each story in the group: its title and cover photo, and a tap takes you there. Each story in the group shows "Part of: Food in Queenstown" at the top, so you can always get back to the main one.

### What's new for contributors

**Link your stories from My Stories.** Each of your published stories now has a link button (the chain icon) in My Stories. Tap it, pick which of your other published stories it belongs under, and save. The link shows on both stories straight away. There's no extra review, because both stories have already been approved. You can change or remove a link the same way.

**A few simple rules.** You can only link your own stories, and only ones that are already published: drafts and stories waiting for review don't get the button. Grouping goes one level deep, so a story that's inside a group can't have its own group, and a main story can't be put inside another one. If you ever take a story down, its link just stops showing.


### Features

* **stories:** link published stories from My Stories, live straight away ([648060b](https://github.com/fr4d96/KakiNotes/commit/648060b67ecd051e0185ed8f0fbe114a4f94c8e9))
* **stories:** sub stories — database and server layer ([529a629](https://github.com/fr4d96/KakiNotes/commit/529a62911e31ec4d3e73fc433bb767ec34bccdd6))
* **stories:** sub stories UI — picker, "Part of" link and sub story list ([f7d0e33](https://github.com/fr4d96/KakiNotes/commit/f7d0e33d97316313f88774cd0cc2822523618dc7))

## [1.1.0](https://github.com/fr4d96/KakiNotes/compare/v1.0.1...v1.1.0) (2026-09-29)

### What's new for contributors

**The story editor is just for words now.** You can no longer drop a photo into the middle of your text. The photo button in the toolbar, the "/photo" shortcut and the "Add to story" button on each photo are gone. You still add photos in the Photos step, and they show in a gallery with your story. Stories that already have photos inside their text still show them.

**One simple caption per photo.** Each photo used to ask for a description, a caption and whether it was "decorative". Now there's one box: a caption, and it's optional. If you write one, it shows under the photo and people using screen readers hear it too. If you leave it empty, that's fine. Nothing nags you about photos without a caption any more.


### Features

* **stories:** words-only story editor and one optional caption per photo ([bd45952](https://github.com/fr4d96/KakiNotes/commit/bd459528488ea4951743dadc918e9ee24c82b58a))

## [1.0.1](https://github.com/fr4d96/KakiNotes/compare/v1.0.0...v1.0.1) (2026-09-26)

### What's new for contributors

**Adding more than one photo works again.** After your first photo uploaded, the second one failed, and so did everything after it: your writing stopped saving, and so did tags and places, until you reloaded the page. Now you can add several photos in a row, even all at once, and keep writing straight after. If your story really was changed somewhere else, say in another tab, you'll see a clear message asking you to reload, not a vague "upload failed".

**Delete only shows up where it works.** A draft that has already been through review (sent in, then sent back or withdrawn, then edited again) can't be deleted. Its earlier versions are part of the review record. My Stories used to show a Delete button on these drafts anyway, and clicking it just failed. Now the button only shows on drafts you can actually delete. If deleting does fail for some reason, you'll see a plain explanation instead of a technical error.


### Bug Fixes

* **stories:** draft delete on reviewed drafts, and saves failing after a photo upload ([eb86d92](https://github.com/fr4d96/KakiNotes/commit/eb86d92e41251be99944b9d0ac93c73e0f71b691))

## [1.0.0](https://github.com/fr4d96/KakiNotes/compare/v0.10.0...v1.0.0) (2026-09-24)

### What's new for everyone

**Stories keep their line breaks.** If a writer pressed Enter once between lines, the published story used to join those lines into one long paragraph. Stories now keep their line breaks exactly as the writer saw them in the editor. This applies to stories that are already published too, so some older stories will now show line breaks where they used to run together.

### What's new for contributors

**Bold and italic switch off again.** Clicking Bold on a word that's already bold now takes the bold off. Before, a second click added more formatting instead of removing it, so the word stayed bold no matter how often you clicked. Italic and strikethrough work the same way, and making bold text italic now gives you bold and italic together.

**The editor looks more like a normal document.** The formatting symbols (the stars around a bold word, the # in front of a heading, the - in front of a bullet point) now stay hidden unless your cursor is right inside that bit of formatting. Before, clicking anywhere on a line showed every symbol on that line at once.

**The review screen matches what you wrote.** The line breaks you type in the editor now show up on the review screen before you submit, instead of everything being squashed into one block.

**A "Free" travel style.** If you travelled by working for your food and bed, house-sitting or hitchhiking, you can now choose "Free" as your travel style, next to the existing options.

**Adding photos no longer loses your writing.** Uploading a photo and going straight back to your story could make the upload fail, or quietly lose the words you had just typed. The photo and your text now save one after the other instead of at the same moment, and if they still happen to clash, the upload tries again instead of giving up.

**No more stuck zoom on iPhone.** Tapping a text box in the story editor on an iPhone used to zoom the whole page in and leave it zoomed. Text boxes are now big enough that iPhones don't zoom. You can still pinch to zoom whenever you want.

**Pressing Done on a photo keeps your place.** On a phone, closing a photo's details after writing its caption used to throw you to the bottom of the page. You now land back on the photo you were describing.

**The editor opens cleanly.** Opening a story to edit it used to make the page flash and ignore your taps for a moment while it rebuilt itself. It now loads in one go.


### Bug Fixes

* **editor:** formatting toggles off, line breaks survive review, Word-like syntax hiding ([0a816d9](https://github.com/fr4d96/KakiNotes/commit/0a816d9ba7fdb2ec965a2fd27bd71f6c03e23f8b))
* **editor:** stop the story-starters card causing a hydration mismatch ([0540504](https://github.com/fr4d96/KakiNotes/commit/0540504110a99ade43edc46c18fdc4ee8aacd39e))
* **mobile:** stop iOS Safari zooming the editor on form fields ([d986830](https://github.com/fr4d96/KakiNotes/commit/d986830c8683ba35ad9d00fe2e6a67647c815fb7))
* **photos:** uploads survive a version clash; caption "Done" keeps your place ([92ec800](https://github.com/fr4d96/KakiNotes/commit/92ec800a473a9d39b6c78ffedf4fb4a930d0e40a))


### Documentation

* **status:** record the 1.0.0 editor and mobile fixes ([33d92a5](https://github.com/fr4d96/KakiNotes/commit/33d92a5ab74e8b037be6097da396a031e1f93bbe))

## [0.10.0](https://github.com/fr4d96/KakiNotes/compare/v0.9.0...v0.10.0) (2026-09-21)

### What's new for contributors

**Tap a photo in the editor to see it big.** The photo tiles in the story editor's Images section used to be small squares you couldn't look at properly. Tap any tile now and the photo opens full-screen — the same viewer readers get on the story page — and you can flick through all your uploaded photos with the arrows, the ← and → keys, or a swipe. The "Details" and "Describe" buttons under each tile work exactly as before.


### Features

* **editor:** photo tiles in the story editor open the full-screen viewer ([c0e9561](https://github.com/fr4d96/KakiNotes/commit/c0e9561c8df87845426dfd9c3ed149608cc903f3))

## [0.9.0](https://github.com/fr4d96/KakiNotes/compare/v0.8.0...v0.9.0) (2026-09-20)

### What's new for everyone

**Tap any photo to see it big.** Photos in a story used to be stuck at the size of the reading column — there was no way to look closer. Now every photo on a story page is tappable. Tap one and it opens on its own, filling the screen on a black background, with a close button in the corner. Tap the black area, press Escape, or hit the ✕ to go back to where you were reading.

**Flick through all the photos in one go.** If a story has more than one photo, the viewer shows "Photo 3 of 12" at the top and lets you move to the next or previous one — with the arrow buttons on either side, the ← and → keys, or by swiping left and right on a phone. It goes through the photos in the story text first, then the ones in the gallery at the bottom, and loops back to the start when you reach the end.

### What's new for contributors

**The same viewer on your preview page.** When you're checking a draft before sending it for review, your photos open in the same full-screen viewer, so you can see exactly what readers will see. Moderators get it on the review page too.


### Features

* **photos:** tap any story photo to view it full-screen, with next/previous ([be8d4e0](https://github.com/fr4d96/KakiNotes/commit/be8d4e0ab7a0a5063153f3e0c45d0c31a8a17009))

## [0.8.0](https://github.com/fr4d96/KakiNotes/compare/v0.7.0...v0.8.0) (2026-09-20)

### What's new for everyone

**Light mode finally looks like the same site as dark mode.** If you use Kakinotes in light mode, the page used to be a warm beige with brown-black text, while dark mode is a deep blue-black with a teal glow. The two didn't match: the dark banner at the top of the home page and the "Share your story" band at the bottom looked pasted in from somewhere else, and the rest of the page came out looking a bit muddy. Light mode now uses the same cool blue-grey family as dark — a soft off-white page, clean white cards, dark blue-black text — so switching between the two feels like the same place in daylight rather than a different website. Text is a touch easier to read too.

**Cards actually look like cards now.** In light mode, the white cards used to sit on an almost-white page with no visible edge, so the stack of featured stories on the home page looked like loose strips instead of a pile. Every card, panel and menu now has a fine outline and a soft shadow underneath it.

**More photo on the featured story.** The big featured story on the home page now gives the photo half the card instead of about a third, so you see more of the picture and less empty space. This applies in both light and dark mode.

**The "where to start reading" answers look clickable.** In light mode the answer boxes in the home-page quiz were flat grey, which looked like disabled buttons. They're now white tiles that lift slightly when you hover over them.


### Features

* **theme:** light mode re-tuned to slate neutrals with real depth ([a8ba2f0](https://github.com/fr4d96/KakiNotes/commit/a8ba2f053c8e5fcd7dd1b47ffe114d2ce6b86459))

## [0.7.0](https://github.com/fr4d96/KakiNotes/compare/v0.6.0...v0.7.0) (2026-09-20)

### What's new for contributors

**You can keep editing a story that's under review.** Until now, once you sent a story for review it was locked until a moderator got to it. Now there's an **Edit anyway** button on the story's preview page, on your My Stories list, and on the editor screen that used to say "not editable". Press it and the story comes out of the review queue and reopens in the editor with everything you wrote, exactly as it was. When you're done, you send it for review again the same way as before. If the story was already published, the version readers can see stays up, unchanged, the whole time — nothing half-edited ever goes live. The button always asks first, so you can't take a story out of review by accident.

### What's new for everyone

**The dead "Destinations" link is gone.** The header and footer had a "Destinations" link that only worked from the home page and did nothing anywhere else. It's been removed; the destination quiz on the home page is still there.


### Features

* **stories:** contributors can keep editing a story that is under review ([1550499](https://github.com/fr4d96/KakiNotes/commit/15504996888dfd39e951a255c15dfc0d7606b301))


### Bug Fixes

* **nav:** remove the Destinations link that went nowhere ([834f56d](https://github.com/fr4d96/KakiNotes/commit/834f56d80941290365ff1a656ea8a3bc202b15c4))

## [0.6.0](https://github.com/fr4d96/KakiNotes/compare/v0.5.0...v0.6.0) (2026-09-16)

### What's new for everyone

**The page now ends where it began.** The dark "Share your story" band at the bottom of the home page used to sit on a stock photograph of a hillside. It now carries the same field of faint dots the page opens on — move across it and the dots nearby light up — but with no stories in it yet: the empty field your story would be added to. With this change there is no stock photography left anywhere on the site; every picture you see was taken by a contributor.

### Features

* **home:** close the page on the night field, not a stock photo ([04d40f1](https://github.com/fr4d96/KakiNotes/commit/04d40f1bbe05c1882375bf76299dff3642f4e659))

## [0.5.0](https://github.com/fr4d96/KakiNotes/compare/v0.4.0...v0.5.0) (2026-09-16)

### What's new for everyone

**The home page opens on the stories, not a stock photo.** The photo slideshow at the top of the home page is gone. In its place is a dark field of faint dots that reacts to you: move your mouse or finger across it and the dots nearby bend toward you and light up. Every published story sits in that field as a brighter point — hover over one, tap it, or reach it with the Tab key to see the story's title and its record (place, kind of work, year), then click to read it. Nothing moves on its own, so there is no pause button any more and nothing plays while you read.

**Places in your language.** The short list of regions at the bottom of the hero now shows Chinese names when the site is set to Chinese. It was always English before.


### Features

* **home:** replace the hero photo slideshow with the night field ([35a9b61](https://github.com/fr4d96/KakiNotes/commit/35a9b61f2a721fb05441a6b2a416a559ca71dfc7))

## [0.4.0](https://github.com/fr4d96/KakiNotes/compare/v0.3.0...v0.4.0) (2026-09-16)

### What's new for everyone

**A bluer, deeper dark mode.** The dark theme's background has shifted from a near-neutral black to a deep navy — the same slate tone used by sites like sindresorhus.com. Cards, panels, search wells and the thin lines around them all follow, so the whole page reads as one cool, night-sky ground instead of a grey-black one. The cyan accent, the text colours and light mode are exactly as they were, and nothing has moved — only the colour underneath changed.


### Features

* **theme:** move the dark ground onto Tailwind's slate hue ([3031d18](https://github.com/fr4d96/KakiNotes/commit/3031d180d7f364f8b3b95cc533f9c18cd37d85b5))

## [0.3.0](https://github.com/fr4d96/KakiNotes/compare/v0.2.2...v0.3.0) (2026-09-16)

### What's new for contributors

**A first question instead of a blank page.** When you start a new story, the Story step now shows a small "Not sure where to start?" card above the editor with one question at a time — things like *"Who did you share a kitchen with, and what did they cook?"* Press **Write about this** and a matching section heading is added to your story with the cursor ready under it. **Show me another** cycles through 32 questions; **Hide** puts the card away for that story. Once you've written about 50 words the card leaves on its own.

**Start from an outline.** On the same card (or by typing `/outline` in the editor) you can drop in nine ready-made section headings — *Why New Zealand, Before I left, The first weeks, Finding work, Where I lived, What it cost, The best of it, The hard parts, What I'd tell myself* — and rename or delete any of them. It only works on an empty story, so it can never overwrite what you've written.

Every question is phrased around what happened to *you*, never as advice, so what you write stays on the right side of the "personal experience, not advice" rule. The questions are available in English and Chinese.

### What's new for everyone

**A tidier header.** When you're signed in, the light/dark switch and the English/中文 switch have moved out of the header and into the menu under your profile icon, just above *Sign out*. Signed-out visitors still see the two buttons in the header.

### Housekeeping

* The moderation guidelines no longer refer to the product by its old name.


### Features

* **editor:** story starters — a first question to answer instead of a blank page ([dbcecbb](https://github.com/fr4d96/KakiNotes/commit/dbcecbb904e8392b8236a7925e2f901ddbe75118))
* **nav:** move the theme and language switches into the profile menu ([e8aee48](https://github.com/fr4d96/KakiNotes/commit/e8aee48ce4b7a9437cbf47326b0836125c284026))

## [0.2.2](https://github.com/fr4d96/KakiNotes/compare/v0.2.1...v0.2.2) (2026-09-15)


### Performance Improvements

* **preview:** mint image preview URLs in one batched round trip ([175b1aa](https://github.com/fr4d96/KakiNotes/commit/175b1aa00281cb6f3fb0a73f37ed05d7002bbbe5))

## [0.2.1](https://github.com/fr4d96/NStoriesZ/compare/v0.2.0...v0.2.1) (2026-09-15)


### Bug Fixes

* **qa:** move the QA index from /index to /qa-index ([aacd591](https://github.com/fr4d96/NStoriesZ/commit/aacd591d2071ac2efbd2c9804f3e984346d627e2))

## [0.2.0](https://github.com/fr4d96/NStoriesZ/compare/v0.1.0...v0.2.0) (2026-09-15)


### Features

* a /notifications page behind the bell ([1b84606](https://github.com/fr4d96/NStoriesZ/commit/1b846065692e2e868c4f2e495c2c5904a4d524c8))
* **admin:** show the rate limits on the admin overview ([f73cc02](https://github.com/fr4d96/NStoriesZ/commit/f73cc0216a9d5f6f9a5c77cbc3c50f724a1dc694))
* **auth:** rate limit password reset ([7390b32](https://github.com/fr4d96/NStoriesZ/commit/7390b32496849d08072ddeaa7d301a52e7827205))
* **auth:** rate limit sign-in ([4ff87f1](https://github.com/fr4d96/NStoriesZ/commit/4ff87f10f413586fa691389a04679d0baf7ce346))
* **auth:** rate limit signup ([5bf5533](https://github.com/fr4d96/NStoriesZ/commit/5bf55336f2b4e33556bbc8b78f0bb3078b8d44d9))
* **auth:** sign in with a username, and /account becomes tabs ([4ecbe7b](https://github.com/fr4d96/NStoriesZ/commit/4ecbe7b71dcc3635b805ef6af040dd4f04d1eee6))
* compress story images the way WhatsApp does ([689a475](https://github.com/fr4d96/NStoriesZ/commit/689a475ca8f15d24dda203a0606aa5de6ba63b32))
* **contributor:** the public identity moves onto contributors ([d948864](https://github.com/fr4d96/NStoriesZ/commit/d94886471df899f62f360c271831e16b4e0d7208))
* **db:** record what a trip cost, category by category ([ff67386](https://github.com/fr4d96/NStoriesZ/commit/ff67386568ef04c05995ec7bb7f61de9e3f87875))
* give admins real tooling and a way to reach it ([3d19c8c](https://github.com/fr4d96/NStoriesZ/commit/3d19c8c115161fc465d027829e0426256f0db6f6))
* **i18n:** CJK font fallback, and the last of the contributor action errors ([4d81b53](https://github.com/fr4d96/NStoriesZ/commit/4d81b538b2045f6d8e5b8f83eed7a6c76bf20cc9))
* **i18n:** next-intl plumbing, locale cookie, and the language toggle ([d4cf2a5](https://github.com/fr4d96/NStoriesZ/commit/d4cf2a5201b11e9de6fd9473d7df265f3016feaa))
* **i18n:** region, destination and category names speak Chinese ([fd9d9aa](https://github.com/fr4d96/NStoriesZ/commit/fd9d9aab26022aab8cb0518fe06dfbf18494cc15))
* **i18n:** translate every public reader-facing screen ([c2ebbdd](https://github.com/fr4d96/NStoriesZ/commit/c2ebbddeb947368b4a0f44bbdfeefb973863f4f9))
* **i18n:** translate notifications, the new-story flows, and the PDF export ([818b8f8](https://github.com/fr4d96/NStoriesZ/commit/818b8f8175b7c5b1bdc55223f45c740ca2b248c5))
* **i18n:** translate the account area and My Stories ([5b2d8ad](https://github.com/fr4d96/NStoriesZ/commit/5b2d8ad2af9656476c3fa57ad1dea87baac81ded))
* **i18n:** translate the shared chrome, auth screens, and their validation ([632c0f8](https://github.com/fr4d96/NStoriesZ/commit/632c0f82906eb2d8fbd5919903efcd0e05a6a66b))
* **i18n:** translate the story editor and preview ([14eea6f](https://github.com/fr4d96/NStoriesZ/commit/14eea6f2a06056e5ff46a0fd0a0c08cfd55ddb81))
* in-app notifications for story review and publication ([a075e19](https://github.com/fr4d96/NStoriesZ/commit/a075e19df54992d1069e34a6cb3c8032585a0f2f))
* make the story editor and landing page worth using ([8ac5ec4](https://github.com/fr4d96/NStoriesZ/commit/8ac5ec4e5ed8c36f1ee22b2d47595c100d1fc9eb))
* **moderation:** say what each image is actually described by ([1918ad3](https://github.com/fr4d96/NStoriesZ/commit/1918ad324b7b2c9534a658185672e52841af5197))
* **my-stories:** edit a published story, and page the list at twelve ([c116b5b](https://github.com/fr4d96/NStoriesZ/commit/c116b5b46abf75ab9f33cc4bd0fa347fab41eef7))
* notify contributors on reject / changes requested, with the reason ([9125336](https://github.com/fr4d96/NStoriesZ/commit/91253363d0f4e6af43595d727b2a70c867d9b361))
* page "The record" five entries at a time ([e2399f4](https://github.com/fr4d96/NStoriesZ/commit/e2399f49f3ab31d8131f1fa9b2406c556e6d5e6b))
* **pdf:** rate limit the PDF import routes ([22d077b](https://github.com/fr4d96/NStoriesZ/commit/22d077b5ac3c23927e05a6cae95a496aba01e263))
* **public:** an aggregate page for what a working holiday actually cost ([4b4913d](https://github.com/fr4d96/NStoriesZ/commit/4b4913d088bac7ac044dcf4e1ab5658c316f61a6))
* **public:** show readers what a trip actually cost ([a1e4253](https://github.com/fr4d96/NStoriesZ/commit/a1e425326e7d18fd958d794ab4bbdcc0c698184f))
* rebuild moderation review around who, when, and what is wrong ([f369569](https://github.com/fr4d96/NStoriesZ/commit/f369569f8dd4aa5f25fe8f84b2c1110a08d31ddb))
* **story:** a contributor can ask for their story to be taken down ([77c0329](https://github.com/fr4d96/NStoriesZ/commit/77c03297a7f3611eaef3d3c5f70450d371fb2421))
* **story:** an Expenses step, with a donut of where the money went ([bef334b](https://github.com/fr4d96/NStoriesZ/commit/bef334ba484e7e66ca1aecebbdf9ad6422505375))
* **story:** contributors can download their own story as a PDF ([082cde5](https://github.com/fr4d96/NStoriesZ/commit/082cde50916d7b1f1f0ae8324e98fd7210673b2f))
* **story:** contributors can name a place we never seeded ([d78f59d](https://github.com/fr4d96/NStoriesZ/commit/d78f59d4f95205ea823034bd5566d7f5d6000697))
* **story:** list_published_stories and get_published_story return the contributor avatar ([468a9bb](https://github.com/fr4d96/NStoriesZ/commit/468a9bbae1b33c0414c4f46a1d4f8f970c9961a9))
* **story:** name your own expense category, and a breakdown holds five ([c364053](https://github.com/fr4d96/NStoriesZ/commit/c36405377a396dd51132902c9149196f69ab67bc))
* **story:** put the brand letterhead on the exported PDF ([4cf103f](https://github.com/fr4d96/NStoriesZ/commit/4cf103fb81c235a58d20131cdf8e60dcac2c8c9b))
* **story:** stories can be kept private, skipping moderation entirely ([b4cb666](https://github.com/fr4d96/NStoriesZ/commit/b4cb6661af9c43f75dad9e40c1da198982bb8097))
* **story:** story cards and the story page show the contributor's avatar ([11f5a7e](https://github.com/fr4d96/NStoriesZ/commit/11f5a7eebdf803e14d0c2addd74ab424666cdea2))
* **story:** the PDF export renders Chinese and emoji ([2a3c596](https://github.com/fr4d96/NStoriesZ/commit/2a3c596ab2e14ed9588e36ca60b1f940007ff9f5))
* turn the moderation overview into a real dashboard ([7187ae9](https://github.com/fr4d96/NStoriesZ/commit/7187ae98cdb765b64cea7ac9a260a210bb511fa6))
* turn writing a story into a guided six-step flow ([3dc6854](https://github.com/fr4d96/NStoriesZ/commit/3dc6854cd6dafdc6a743c56af4dead434ed4bc09))


### Bug Fixes

* **admin:** make the rate-limits table readable on a phone ([a96692b](https://github.com/fr4d96/NStoriesZ/commit/a96692bdfd85ebed64b87e9a5a64c645382b7ee9))
* bypass Vercel's function body limit for image uploads ([87956b9](https://github.com/fr4d96/NStoriesZ/commit/87956b9fb1c0f21a109a36a5d54050cd3ed60a20))
* cancel the record's pending scroll frame on unmount ([7dcdef6](https://github.com/fr4d96/NStoriesZ/commit/7dcdef66592510f2c38f50bfbdd7a818325f25a2))
* close the findings from a full-codebase audit ([3b1e705](https://github.com/fr4d96/NStoriesZ/commit/3b1e705cae4118f8cd23492b40b8fb369fd75e20))
* **contributor:** avatar initial takes a code point, not a UTF-16 unit ([116fce9](https://github.com/fr4d96/NStoriesZ/commit/116fce910b2a39560cdc35a091eb5b4e6b631851))
* **db:** a draft with an expense breakdown could not be deleted ([dd3f0c7](https://github.com/fr4d96/NStoriesZ/commit/dd3f0c734a850ee636d8c048288898b22657025c))
* **db:** copy contributor-authored labels into the next draft revision ([1a611ec](https://github.com/fr4d96/NStoriesZ/commit/1a611ec492b2f3ce80b3057b7b38d61f7f29a7e4))
* **editor:** nothing could be saved on a story with no body text yet ([25fd65d](https://github.com/fr4d96/NStoriesZ/commit/25fd65d391cd66a3d8dae1f4bd9d713cc8e2d89c))
* give HEIC uploads a bigger raw-size ceiling than JPEG/PNG/WebP ([a094d70](https://github.com/fr4d96/NStoriesZ/commit/a094d702904c9567e5f5c9758390162c56719e65))
* give light mode its own elevation strategy ([703971c](https://github.com/fr4d96/NStoriesZ/commit/703971cbbe7099ed62305dfe7f5dd65cf87db9c4))
* **i18n:** stop the story and byline pages caching what they never cached ([b094b94](https://github.com/fr4d96/NStoriesZ/commit/b094b9494b0b638cc2731c95dc5c3df9fce48a8a))
* **i18n:** the editor's required marker, back link, and save-error banner ([2d86e15](https://github.com/fr4d96/NStoriesZ/commit/2d86e154710acd244e5ce2d509512c1b7fac47b8))
* let a failed story media actually be re-processed ([a44144d](https://github.com/fr4d96/NStoriesZ/commit/a44144ddf2000edabd1613917f8fef4bf9c622e2))
* make HEIC iPhone/iPad uploads work on Vercel ([b29fc68](https://github.com/fr4d96/NStoriesZ/commit/b29fc68aee53cc89c509bea099e5d42597506106))
* **moderation:** the takedown queue had no horizontal padding at all ([85e576d](https://github.com/fr4d96/NStoriesZ/commit/85e576dadffd74bd73dffe1683d448d9aaa8e9e1))
* **public:** the story page's donut sits beside its legend, not above it ([189d7db](https://github.com/fr4d96/NStoriesZ/commit/189d7dbc02199cf07ff5f0f836d026a83fd4f92d))
* **report:** send a signed-out reporter back to the story by slug, not uuid ([16756f6](https://github.com/fr4d96/NStoriesZ/commit/16756f60b738e10b903c448541203b07dc66f170))
* ship libvips so sharp-using routes stop 500ing on Vercel ([a3e9b2c](https://github.com/fr4d96/NStoriesZ/commit/a3e9b2c6cbbee1ea1e487415bb25e2d30ee88e01))
* **staff:** one staff header, so the nav stops wrapping into the title ([e263ca9](https://github.com/fr4d96/NStoriesZ/commit/e263ca9021ed2baa79150be8133f389c8ab55fe2))
* **staff:** put the brand logo beside the wordmark on staff dashboards ([44f72da](https://github.com/fr4d96/NStoriesZ/commit/44f72daf64ed87d9678b8a012b469ad49ac937da))
* stop cover-thumbnail flicker and duplicate/incomplete location entries ([2f94824](https://github.com/fr4d96/NStoriesZ/commit/2f948248b6cbd8f8236e1b0426bfbfaababa3827))
* stop story images being stored corrupted on Vercel ([ed7c190](https://github.com/fr4d96/NStoriesZ/commit/ed7c190726974a056bb53639fe22bc3e40598176))
* stop the landing page scrolling sideways at 375px ([a647f82](https://github.com/fr4d96/NStoriesZ/commit/a647f82d9ab7a7a01a837f6d346963688cb194d9))
* **story:** anonymous attribution is actually anonymous ([2b92bdf](https://github.com/fr4d96/NStoriesZ/commit/2b92bdf250db85ce528dce4d13bb4e95bd6f54bd))
* **story:** stop the PDF export dragging the whole project into its bundle ([1aee56d](https://github.com/fr4d96/NStoriesZ/commit/1aee56d66721b2394e6c0534d9ca3cc3d4013894))
* **story:** the editor's donut centres in its column instead of floating high ([06faa20](https://github.com/fr4d96/NStoriesZ/commit/06faa20bb6d406ba660e64383904e86232e3a662))
* **story:** the expense donut caused a hydration mismatch on every render ([aba47bd](https://github.com/fr4d96/NStoriesZ/commit/aba47bd474d2e0c471dca351c803ea5b7452445f))
* **story:** the step rail shows every label again, in room it actually has ([6724b97](https://github.com/fr4d96/NStoriesZ/commit/6724b97664b3095531c5c9079bbbbf4c69db4293))
* **story:** the step rail was printing outside its own container ([1913215](https://github.com/fr4d96/NStoriesZ/commit/1913215a8ad5e3311d4edc07db3502f0b88c38f1))
* surface real upload errors, cut HEIC peak memory ([1e01da8](https://github.com/fr4d96/NStoriesZ/commit/1e01da8d86716c86b5df4b0e48da612d7c7e9120))
* **tags:** open the tag list from its own button, not while you type ([0fce216](https://github.com/fr4d96/NStoriesZ/commit/0fce21625ea812e979154f301fb616c35012d129))
* **test:** explain, clean up, and guard the orphaned cleanup rows ([511e89e](https://github.com/fr4d96/NStoriesZ/commit/511e89e2056f3d4b1315c97fe367900011f4d10b))
* **test:** the RLS cleanup script was missing two child tables ([fa7eb2b](https://github.com/fr4d96/NStoriesZ/commit/fa7eb2b2cfd0c339a4395e4efb90ae8bb5b785f7))


### Performance Improvements

* **home:** stop scroll jank — blur budget, fill mode, and the hero's four layers ([695093a](https://github.com/fr4d96/NStoriesZ/commit/695093a9aae59bc771e7ec2327395c63574da48c))
* **my-stories:** one RPC per page, not one preview call per story ([3326b5d](https://github.com/fr4d96/NStoriesZ/commit/3326b5d1bc9793fc9f35a77e2f33c91ffc17ac7c))
* **public:** cache public page data now the language cookie makes routes dynamic ([c6d6e1c](https://github.com/fr4d96/NStoriesZ/commit/c6d6e1ca4a70518d909eb33a57a7d89b0875bd43))
