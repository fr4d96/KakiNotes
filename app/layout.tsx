import type { Metadata, Viewport } from "next";
import { Figtree, Fredoka, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { ToastProvider } from "@/components/ui/toast";
import { PhotoLightboxProvider } from "@/components/ui/photo-lightbox";
import { BottomTabBar } from "@/components/bottom-tab-bar";
import { NewStoryPopup } from "@/app/(contributor)/stories/new/new-story-popup";
import { SiteHeader } from "@/components/site-header";
import { TouchActive } from "@/components/touch-active";
import { AppSplash } from "@/components/app-splash";
import { ClickPulse } from "@/components/click-pulse";
import { appleStartupImages } from "@/lib/pwa/splash-screens";
import { themeInitScript } from "@/lib/theme-init-script";
import {
  THEME_BACKGROUND,
  criticalBackgroundCss,
} from "@/lib/theme/theme-color";
import { InAppHistory } from "@/components/in-app-history";
import { NoPinchZoom } from "@/components/no-pinch-zoom";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { ThemeColorSync } from "@/components/theme-color-sync";
import "./globals.css";

// The app's typeface is Figtree (2026-11-17 redesign): a warm, rounded,
// very legible sans for long reading on a phone. next/font self-hosts it at
// build time -- no npm dependency, no request to Google from the reader.
// It feeds --font-sans in app/globals.css, whose fallback stack (and its
// Chinese faces) stays behind it. Geist_Mono stays for code and the few
// tabular figures that want a mono.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

// Fredoka (2026-12-12 KakiMizu-feel pass): KakiMizu's rounded face, for
// headings and controls only, self-hosted by next/font like Figtree. Long
// story text stays on Figtree (see the end of app/globals.css and DESIGN.md).
const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: "Kakinotes",
      template: "%s | Kakinotes",
    },
    description: t("siteDescription"),
    robots: { index: true, follow: true },
    // Home-screen launch on iOS: full-screen (no Safari chrome) and the
    // name shown under the icon. See "Installable web app (PWA)" in
    // docs/architecture.md. The only service worker is the offline screen
    // (public/sw.js), which caches no pages or content.
    appleWebApp: {
      capable: true,
      title: "Kakinotes",
      statusBarStyle: "default",
      // iOS launch images, shown while the home-screen app starts
      // (lib/pwa/splash-screens.ts); the in-app splash takes over after.
      startupImage: appleStartupImages(),
    },
  };
}

// `viewportFit: "cover"` lets the page run edge to edge on notched iPhones;
// the sticky header and the bottom tab bar pad themselves with
// env(safe-area-inset-*) to compensate. Pinch-zoom is deliberately left
// enabled (no maximumScale / userScalable): the iOS form-field zoom is
// handled by a 16px font floor in app/globals.css instead (WCAG 1.4.4).
// The installed home-screen app is the one exception: there pinch-zoom of
// the whole page is switched off so it feels like an app
// (components/no-pinch-zoom.tsx); Safari tabs keep it.
// Colours are --background in app/globals.css (light / dark). These two
// follow the PHONE's setting; a theme chosen in Settings rewrites them
// (components/theme-color-sync.tsx). `colorScheme` lets the
// browser paint its own default canvas dark in dark mode before any CSS.
export const viewport: Viewport = {
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_BACKGROUND.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_BACKGROUND.dark },
  ],
};

/**
 * Deliberately bare: no header, footer, or session check here. Each route
 * group (public, auth, contributor) supplies its own nav in its own layout.
 *
 * Since 2026-09-14 this layout is NOT static: getLocale() reads the
 * language cookie (i18n/request.ts), and reading a cookie makes every route
 * beneath it render per request. That is a deliberate trade -- <html lang>,
 * Server Component copy and generateMetadata() all need the locale before
 * any client code runs, and a URL prefix was rejected because story content
 * is never translated. The public pages that used to rely on ISR now cache
 * their DATA instead (lib/story/public-queries.ts, unstable_cache with the
 * same 60s/3600s windows), so the database sees the same load as before;
 * only the HTML is re-rendered per request.
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const t = await getTranslations("common");

  return (
    // lang is the real locale, not a constant: screen readers pick their
    // voice from it, so it must flip with the toggle (Engineering Rule 19).
    <html
      lang={locale}
      className={`${figtree.variable} ${fredoka.variable} ${geistMono.variable} h-full antialiased`}
      // The blocking inline script below sets data-theme before hydration,
      // deliberately differing from the server-rendered markup (which has
      // no data-theme attribute) -- suppressHydrationWarning tells React
      // this specific, expected attribute mismatch is fine, matching the
      // standard pattern for a pre-hydration theme script.
      suppressHydrationWarning
      // globals.css makes <html> scroll smoothly (anchor jumps); this tells
      // Next.js to switch that off while it scrolls a new page to the top,
      // so the page never visibly scrolls during a page change.
      data-scroll-behavior="smooth"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* The theme's background on the very first frame, before
            globals.css loads -- no white frame on a cold start, a reload or
            a page change that outruns the stylesheet. Static, our own CSS. */}
        <style dangerouslySetInnerHTML={{ __html: criticalBackgroundCss }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* Home-screen app only: covers the page until it is ready. */}
        <AppSplash />
        {/* Opts iOS into :active on non-link elements (.press feedback). */}
        <TouchActive />
        {/* Spring-back pulse on every button tap/click, app-wide. */}
        <ClickPulse />
        {/* Lets a story's back arrow use router.back() safely. */}
        <InAppHistory />
        {/* Home-screen app only: no pinch-zooming the whole page. */}
        <NoPinchZoom />
        {/* Offline screen when the site can't be reached (public/sw.js). */}
        <ServiceWorkerRegister />
        {/* Status-bar tint follows a theme chosen in Settings. */}
        <ThemeColorSync />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-black focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600"
        >
          {t("skipToMain")}
        </a>
        {/* No props: in a Server Component the provider inherits locale,
            messages and time zone from i18n/request.ts, and hands them to
            every Client Component that calls useTranslations(). */}
        <NextIntlClientProvider>
          {/* Home-screen app only: pull down at the top to refresh. Inside
              the provider -- it has translated text. */}
          <PullToRefresh />
          <ToastProvider>
            {/* One photo viewer for the whole site: any LightboxPhoto on the
                current page opens it, and it pages through all of them. */}
            {/* The one header, for the same reason as the tab bar below:
                drawn here it survives taps that cross route groups. It
                draws nothing on staff, note and dev screens
                (lib/navigation/app-chrome.ts). */}
            <SiteHeader />
            <PhotoLightboxProvider>{children}</PhotoLightboxProvider>
          </ToastProvider>
          {/* The phone tab bar lives here, in the one layout every route
              shares, so switching tabs never unmounts it -- even when the
              tap crosses route groups (Home/Stories/Profile are public,
              Folders/My Stories are contributor), where Next.js rebuilds
              the group's layout and app/loading.tsx stands in for it. It
              decides from the path where it shows (bottom-tab-bar.tsx). */}
          <BottomTabBar />
          {/* "New story" opens this pop-up from any screen, so it lives
              in the one layout every route shares (new-story-popup.tsx). */}
          <NewStoryPopup />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
