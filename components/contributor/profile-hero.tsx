import type { CSSProperties, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ContributorAvatar } from "@/components/contributor/contributor-avatar";
import { ProBadge } from "@/components/plans/pro-badge";
import { ResolvingImage } from "@/components/ui/resolving-image";
import { yearSpan } from "@/lib/story/contributor-profile-facts";

/**
 * The top of a contributor's public profile: a banner made of their own
 * published story covers, the avatar overlapping its lower edge, the name,
 * where they are from, their bio, and a three-cell glance strip.
 *
 * Only public values arrive here: the fields get_public_contributor()
 * returns (Engineering Rule 16) and covers of stories that are already
 * shown as cards further down the page (Rules 10/12/14 -- the same
 * approved, public card covers, never anything new). The banner is
 * decorative and aria-hidden: every story in it is listed below.
 *
 * Motion (app/globals.css, "Contributor profile"): the banner tiles settle
 * in, the avatar springs up, the words rise on one short stagger. All of it
 * is off under prefers-reduced-motion, where everything simply renders.
 */
export function ProfileHero({
  displayName,
  avatarEmoji,
  from,
  bio,
  covers,
  storyCount,
  placeCount,
  tripYears,
  isPro = false,
  children,
}: {
  displayName: string;
  avatarEmoji: string | null;
  /** The localized home country name, or empty for none. */
  from: string | null | undefined;
  bio: string | null | undefined;
  /** Up to three public card-cover URLs, newest story first. */
  covers: readonly string[];
  /** Published stories in this country (the facts row's count). */
  storyCount: number;
  /** Distinct places in the facts row; 0 hides the cell. */
  placeCount: number;
  /** The facts row's trip years; none hides the cell. */
  tripYears: readonly number[] | null | undefined;
  /** Show the public Pro badge beside the name. */
  isPro?: boolean;
  /** Rendered under the glance strip (the Stories | Journey tabs). */
  children?: ReactNode;
}) {
  const t = useTranslations("contributors");
  const tImages = useTranslations("editor.images");
  // The glance strip. Every value comes from the facts row
  // (contributor_public_facts(), Rules 10/12), so the profile and its
  // Journey page show the same numbers.
  const years = yearSpan(tripYears);
  const stats = [
    {
      label: t("statStories", { count: storyCount }),
      value: String(storyCount),
    },
    ...(placeCount > 0
      ? [
          {
            label: t("statPlaces", { count: placeCount }),
            value: String(placeCount),
          },
        ]
      : []),
    ...(years
      ? [{ label: t("statYears", { count: years.count }), value: years.label }]
      : []),
  ];
  const rise = (i: number) => ({ "--i": i }) as CSSProperties;

  return (
    <header>
      <div
        aria-hidden="true"
        data-testid="profile-banner"
        className={`grid h-36 gap-1.5 sm:h-56 sm:gap-2 ${
          covers.length >= 3
            ? "grid-cols-[2fr_1fr] grid-rows-2"
            : covers.length === 2
              ? "grid-cols-2"
              : "grid-cols-1"
        }`}
      >
        {covers.length === 0 ? (
          // No published cover yet: a soft wash in the accent family, the
          // same tint as the tag pills, so the avatar still has a ground.
          <div className="profile-banner-tile rounded-3xl bg-tag-background" />
        ) : (
          covers.map((url, i) => (
            <div
              key={url}
              style={rise(i)}
              className={`profile-banner-tile relative overflow-hidden rounded-2xl bg-surface-muted shadow-sm ${
                covers.length >= 3 && i === 0 ? "row-span-2" : ""
              }`}
            >
              <ResolvingImage
                src={url}
                alt=""
                loading={i === 0 ? "eager" : "lazy"}
                loadingLabel={tImages("loading")}
                wrapperClassName="relative block h-full w-full"
                className="h-full w-full object-cover"
              />
            </div>
          ))
        )}
      </div>

      {/* The avatar overlaps the banner's lower edge; a ring in the page
          ground cuts it cleanly out of the photo behind it. */}
      <div className="relative -mt-12 px-3 sm:-mt-14 sm:px-5">
        <span className="profile-pop inline-flex rounded-full shadow-md ring-4 ring-background">
          <ContributorAvatar
            emoji={avatarEmoji}
            displayName={displayName}
            className="h-24 w-24 text-5xl sm:h-28 sm:w-28 sm:text-6xl"
          />
        </span>
      </div>

      <div className="mt-3 px-1 sm:px-2">
        <h1
          style={rise(1)}
          className="profile-rise text-3xl leading-tight font-extrabold tracking-tight text-balance break-words sm:text-4xl"
        >
          {displayName}
          {isPro ? <ProBadge className="ml-2" /> : null}
        </h1>
        {from ? (
          <p
            style={rise(2)}
            className="profile-rise mt-1 text-sm font-medium text-muted-foreground"
          >
            {t("fromCountry", { country: from })}
          </p>
        ) : null}

        {bio ? (
          // Plain text from the contributor, rendered as a React text node
          // (never HTML, Engineering Rules 6-7). whitespace-pre-line keeps
          // the line breaks they typed; break-words stops a long unbroken
          // URL widening the phone layout.
          <p
            data-testid="contributor-bio"
            style={rise(3)}
            className="profile-rise mt-4 max-w-[65ch] text-base leading-relaxed whitespace-pre-line break-words text-foreground/80"
          >
            {bio}
          </p>
        ) : null}

        {stats.length > 0 ? (
          <dl
            aria-label={t("glanceLabel")}
            style={rise(4)}
            className={`profile-rise mt-5 grid max-w-md divide-x divide-border-subtle border-y border-border-subtle py-3 ${
              stats.length === 3
                ? "grid-cols-3"
                : stats.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-1"
            }`}
          >
            {stats.map((stat) => (
              // Value above, label below (the story page's info strip), but
              // dt first in the source so it is read "Stories, 12".
              <div
                key={stat.label}
                className="flex flex-col-reverse items-center gap-0.5 px-2 text-center"
              >
                <dt className="text-xs font-semibold text-muted-foreground">
                  {stat.label}
                </dt>
                <dd className="m-0 text-xl font-extrabold tracking-tight tabular-nums">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>

      {children}
    </header>
  );
}
