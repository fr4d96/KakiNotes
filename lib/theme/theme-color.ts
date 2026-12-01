/**
 * The page background of each theme, for the places that must know it
 * before (or without) app/globals.css: the browser/status-bar tint
 * (<meta name="theme-color">), the pre-CSS <html> background in
 * app/layout.tsx, and the viewport export. Must equal --background in
 * app/globals.css (DESIGN.md `light-background` / `dark-background`).
 */
export const THEME_BACKGROUND = {
  light: "#f2f0ec",
  dark: "#1c1a18",
} as const;

/**
 * Makes the status-bar / browser tint follow a theme the reader CHOSE in
 * Settings, which can differ from the phone's setting. app/layout.tsx's
 * `themeColor` (two metas keyed on prefers-color-scheme) only follows the
 * phone; a mismatch draws a light strip above a dark app, or a dark one
 * above a light app, at the top of the iOS home-screen app.
 *
 * It rewrites the existing theme-color metas in place (after hydration --
 * a node added to <head> before React hydrates it is dropped), remembering
 * each one's own `media` / `content` so "system" can put them back and the
 * pair tracks the phone live again.
 */
export function applyThemeColor(
  choice: "light" | "dark" | "system",
  doc: Document = document,
) {
  doc
    .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
    .forEach((meta) => {
      if (meta.dataset.knContent === undefined) {
        meta.dataset.knContent = meta.content;
        meta.dataset.knMedia = meta.getAttribute("media") ?? "";
      }
      if (choice === "system") {
        meta.content = meta.dataset.knContent;
        if (meta.dataset.knMedia)
          meta.setAttribute("media", meta.dataset.knMedia);
        else meta.removeAttribute("media");
      } else {
        meta.content = THEME_BACKGROUND[choice];
        meta.removeAttribute("media");
      }
    });
}

/**
 * Critical CSS, inlined in <head> so <html> is painted with the theme's
 * background on the very first frame, before app/globals.css arrives (and
 * under any gap in a view-transition snapshot). Without it the first frame
 * of a cold start or a full reload is the browser's default white.
 */
export const criticalBackgroundCss =
  `html{background-color:${THEME_BACKGROUND.light}}` +
  `html[data-theme="dark"]{background-color:${THEME_BACKGROUND.dark}}` +
  `@media (prefers-color-scheme: dark){html:not([data-theme="light"]){background-color:${THEME_BACKGROUND.dark}}}`;
