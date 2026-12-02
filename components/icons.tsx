/**
 * Kakinotes icon set.
 *
 * Custom line icons (no icon library dependency — see docs/design-brief.md
 * "Technical constraints"). Consistent 24x24 grid, 1.6 stroke, rounded caps,
 * `currentColor` throughout so callers set color via text/className like any
 * other inline element (e.g. `text-fern`, `text-accent`).
 */
import type { SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

/** An open, ruled journal page — stories/journal entries. */
export function JournalIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 5.5C4 4.67 4.67 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5v-13Z" />
      <path d="M20 5.5c0-.83-.67-1.5-1.5-1.5H13v16h5.5c.83 0 1.5-.67 1.5-1.5v-13Z" />
      <path d="M14.5 8.5h3M14.5 11.5h3M14.5 14.5h2" />
    </svg>
  );
}

/** Region / destination marker. */
export function MapPinIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 21s-6.75-6.13-6.75-11.25a6.75 6.75 0 0 1 13.5 0C18.75 14.87 12 21 12 21Z" />
      <circle cx="12" cy="9.75" r="2.25" />
    </svg>
  );
}

/** Work type / employment classification. */
export function WorkTypeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="8" width="17" height="11" rx="1.75" />
      <path d="M8.5 8V6.25A1.75 1.75 0 0 1 10.25 4.5h3.5A1.75 1.75 0 0 1 15.5 6.25V8" />
      <path d="M3.5 13h17" />
    </svg>
  );
}

/** Trip year / travel dates. */
export function TripYearIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="5" width="17" height="15" rx="1.75" />
      <path d="M3.5 9.5h17" />
      <path d="M8 3v3.5M16 3v3.5" />
      <path d="M7.5 13h2.25M7.5 16.25h2.25M11.5 13h2.25M11.5 16.25h2.25" />
    </svg>
  );
}

/** Contributor / pseudonym attribution. */
export function ContributorIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="8.25" r="3.25" />
      <path d="M5.5 19.5c0-3.45 2.9-6.25 6.5-6.25s6.5 2.8 6.5 6.25" />
    </svg>
  );
}

/** A house outline — the Home tab. */
export function HomeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M5.75 9.5V19.5h12.5V9.5" />
      <path d="M10 19.5v-5h4v5" />
    </svg>
  );
}

/** Two people — the Contributors tab. */
export function UsersIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19c0-3.04 2.46-5.5 5.5-5.5s5.5 2.46 5.5 5.5" />
      <path d="M15.5 5.75a3 3 0 0 1 0 5.5" />
      <path d="M17 13.75c2.07.5 3.5 2.3 3.5 4.75" />
    </svg>
  );
}

/** Blockquote — one of the story content block types. */
export function QuoteBlockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7.5 6.75c-2.07 0-3.75 1.68-3.75 3.75 0 1.87 1.37 3.42 3.16 3.7-.32 1.28-1.19 2.25-2.41 2.8" />
      <path d="M16.5 6.75c-2.07 0-3.75 1.68-3.75 3.75 0 1.87 1.37 3.42 3.16 3.7-.32 1.28-1.19 2.25-2.41 2.8" />
    </svg>
  );
}

/** List block. */
export function ListBlockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="17.5" r="1" fill="currentColor" stroke="none" />
      <path d="M9 6.5h10.5M9 12h10.5M9 17.5h10.5" />
    </svg>
  );
}

/** Heading block. */
export function HeadingBlockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 5v14M13 5v14M5 12h8" />
      <path d="M17 10.5c.5-1 1.5-1.5 2.5-1 .9.44 1.1 1.53.4 2.3L17 15.5h3.5" />
    </svg>
  );
}

/** Ordered image gallery. */
export function GalleryIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="5.5" width="13" height="13" rx="1.75" />
      <circle cx="8" cy="10" r="1.35" />
      <path d="M4.5 17 9 12.75l2.5 2.25 2.5-2.5 2.5 2.5" />
      <path d="M19.5 8.5v9a1.75 1.75 0 0 1-1.75 1.75h-9" />
    </svg>
  );
}

/** Filter panel control. */
export function FilterIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M7 12h10M10 18h4" />
      <circle cx="9" cy="6" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Sort control: two opposed arrows. */
export function SortIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 19V5M4.5 8.5 8 5l3.5 3.5" />
      <path d="M16 5v14M12.5 15.5 16 19l3.5-3.5" />
    </svg>
  );
}

/** "Find a story like yours" search. */
export function StorySearchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="10.5" cy="10.5" r="6.25" />
      <path d="M15.3 15.3 20 20" />
      <path d="M8 10.5c0-1.4 1.12-2.5 2.5-2.5" />
    </svg>
  );
}

/**
 * "Personal experience, not advice" label — an open speech bubble with a
 * small mark, deliberately not a checkmark/badge/star shape (Rule 17 asks
 * for a clear disclosure, not an endorsement signal).
 */
export function PersonalExperienceIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 6.75A2.25 2.25 0 0 1 6.75 4.5h10.5a2.25 2.25 0 0 1 2.25 2.25v7.5a2.25 2.25 0 0 1-2.25 2.25H10l-4 3.25v-3.25H6.75a2.25 2.25 0 0 1-2.25-2.25v-7.5Z" />
      <path d="M8.5 9.75h7M8.5 12.75h4.5" />
    </svg>
  );
}

/** Related stories module — a small stack of cards. */
export function RelatedStoriesIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="6" y="8.5" width="14" height="10" rx="1.75" />
      <path d="M4 15V6.75A1.75 1.75 0 0 1 5.75 5H15" />
    </svg>
  );
}

/** Consent given / verified — editorial & moderation workflows. */
export function ConsentCheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.75 19 6.5v5.25c0 4.4-2.98 7.66-7 8.75-4.02-1.09-7-4.35-7-8.75V6.5L12 3.75Z" />
      <path d="M9 12.25l2 2 4-4.25" />
    </svg>
  );
}

/** Editorial preparation — import/attribution cleanup. */
export function EditorialPencilIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M15.5 4.5 19.5 8.5 8.75 19.25 4 20l.75-4.75L15.5 4.5Z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}

/** Moderation queue — pending review. */
export function ModerationQueueIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

/** Read a story / continue reading CTA. */
/** "Go back" -- the top-left arrow of a sub-page (components/back-link.tsx). */
export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M19.5 12h-15" />
      <path d="M10.5 6l-6 6 6 6" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 12h15" />
      <path d="M13.5 6l6 6-6 6" />
    </svg>
  );
}

/** Success confirmation — the toast system's "done" state. */
export function CheckCircleIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M8.5 12.25l2.5 2.5 4.5-5" />
    </svg>
  );
}

/** Error/warning confirmation — the toast system's "failed" state. */
export function AlertCircleIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 7.75v5" />
      <path d="M12 16.25h.01" />
    </svg>
  );
}

/** Dismiss — closes a toast or other transient panel. */
export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

/** Preview / review a story. */
export function EyeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.75" />
    </svg>
  );
}

/** Permanently delete. */
export function TrashIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V5.25c0-.69.56-1.25 1.25-1.25h2.5c.69 0 1.25.56 1.25 1.25V7" />
      <path d="M6.5 7l.75 12c.05.9.8 1.6 1.7 1.6h6.1c.9 0 1.65-.7 1.7-1.6L17.5 7" />
      <path d="M10.25 11v6M13.75 11v6" />
    </svg>
  );
}

/**
 * Take a published story out of public view (contributor withdrawal). The
 * struck-through eye is deliberately a variation on EyeIcon rather than
 * anything trash-like: withdrawal hides a story, it never deletes it, and
 * the two actions sit next to each other in My Stories.
 */
export function HiddenEyeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 3l18 18" />
      <path d="M10.2 6.1c.58-.1 1.18-.15 1.8-.15 6 0 9.5 6.5 9.5 6.5a17.6 17.6 0 0 1-3.4 4.2" />
      <path d="M6.4 8.3A17.6 17.6 0 0 0 2.5 12.45S6 18.95 12 18.95c1.6 0 3-.47 4.2-1.14" />
      <path d="M10.05 10.5a2.75 2.75 0 0 0 3.9 3.87" />
    </svg>
  );
}

/**
 * Download a copy — an arrow coming down into a tray. Used beside the
 * "Download a copy" link on a contributor's private preview page, which is
 * the only entry point to their own PDF export
 * (app/(contributor)/stories/[id]/export).
 *
 * Deliberately not a page/document glyph: what matters is the ACT of taking a
 * copy away, not the file format, and JournalIcon already stands for "a
 * story" elsewhere in the app.
 */
export function DownloadIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.75v10.5" />
      <path d="M8.25 10.5 12 14.25l3.75-3.75" />
      <path d="M4.5 16.5v1.75c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V16.5" />
    </svg>
  );
}

/**
 * A bare chevron, pointing right at rest. Used as the disclosure marker on
 * My Stories' collapsible status sections, rotated 90° when the section is
 * open. Separate from ArrowRightIcon (which has a shaft and reads as
 * "go somewhere"): this one only ever means "there is more under here".
 */
export function ChevronIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9.5 5.5 16 12l-6.5 6.5" />
    </svg>
  );
}

/** Notifications — the header bell. */
/** Three lines -- "open the menu". */
export function MenuIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />
    </svg>
  );
}

/** A light bulb -- "ideas", e.g. the story editor's writing prompts. */
export function LightBulbIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 17.25h6" />
      <path d="M10 20.25h4" />
      <path d="M9.25 14.25c0-1.6-2.75-3-2.75-6a5.5 5.5 0 0 1 11 0c0 3-2.75 4.4-2.75 6v.75h-5.5z" />
    </svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6.5 16.25V11a5.5 5.5 0 0 1 11 0v5.25" />
      <path d="M5 16.25h14" />
      <path d="M10 19.25a2 2 0 0 0 4 0" />
      <path d="M12 4.25v1.25" />
    </svg>
  );
}

/**
 * Two interlocked chain links. No longer used by the story folders view
 * (app/(contributor)/my-stories/map/, since 2026-10-21's folder redesign
 * replaced the free-link story map), kept in case another feature wants a
 * generic "linked" glyph.
 */
export function LinkIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9.5 14.5 14.5 9.5" />
      <path d="M11 6.5l1.4-1.4a3.2 3.2 0 0 1 4.5 4.5L15.5 11" />
      <path d="M13 17.5l-1.4 1.4a3.2 3.2 0 0 1-4.5-4.5L8.5 13" />
    </svg>
  );
}

/**
 * A folder. No longer used by Trips (formerly story folders,
 * app/(contributor)/my-stories/map/), which took RouteIcon on 2026-12-02;
 * kept as a generic glyph.
 */
export function FolderIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7.25A1.75 1.75 0 0 1 5.75 5.5h3.69c.5 0 .97.2 1.32.55l1.09 1.1c.35.35.82.55 1.32.55h6.11A1.75 1.75 0 0 1 21 9.45v8.3a1.75 1.75 0 0 1-1.75 1.75H5.75A1.75 1.75 0 0 1 4 17.75V7.25Z" />
    </svg>
  );
}

/** Create something new (New Story). */
export function PlusIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/** Bring an existing document in (PDF import): a page with an arrow entering it. */
export function ImportIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14 3.5H7.75A1.75 1.75 0 0 0 6 5.25v13.5c0 .97.78 1.75 1.75 1.75h8.5c.97 0 1.75-.78 1.75-1.75V7.5l-4-4Z" />
      <path d="M14 3.5v4h4" />
      <path d="M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5" />
    </svg>
  );
}

/** A route between stops (the contributor's journey map). */
export function RouteIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16" />
    </svg>
  );
}

/** Big cards: two full-width cards stacked -- the Stories tab's card-size switch. */
export function CardsBigIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="3.5" width="16" height="7.5" rx="1.5" />
      <rect x="4" y="13" width="16" height="7.5" rx="1.5" />
    </svg>
  );
}

/** Small cards: a 2x2 grid -- the Stories tab's card-size switch. */
export function CardsSmallIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </svg>
  );
}

/** Pause -- stops the home hero's ambient motion. */
export function PauseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8.5 5.5v13M15.5 5.5v13" strokeWidth={2.2} />
    </svg>
  );
}

/** Play -- restarts the home hero's ambient motion. */
export function PlayIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 5.8v12.4a.6.6 0 0 0 .9.5l9.6-6.2a.6.6 0 0 0 0-1l-9.6-6.2a.6.6 0 0 0-.9.5Z" />
    </svg>
  );
}

/** Settings: three sliders -- theme, accent, language live behind it. */
export function SettingsIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h9M17 6h3M4 12h2M10 12h10M4 18h10M18 18h2" />
      <circle cx="15" cy="6" r="2" />
      <circle cx="8" cy="12" r="2" />
      <circle cx="16" cy="18" r="2" />
    </svg>
  );
}

/** Money a traveller recorded -- the cost fact on a story page. */
export function WalletIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17a1.5 1.5 0 0 1 1.5 1.5V8" />
      <path d="M4 7.5v9A2.5 2.5 0 0 0 6.5 19h12a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 8h-12A2.5 2.5 0 0 1 4 7.5Z" />
      <path d="M16.25 13.5h.5" />
    </svg>
  );
}
