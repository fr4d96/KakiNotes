import { intlLocale, type Locale } from "@/i18n/locales";
import { formatTripRange, tripDays } from "@/lib/story/story-glance";

/**
 * The arithmetic behind the Trips tab's timeline
 * (app/(contributor)/my-stories/map/story-folders-view.tsx): which order a
 * trip's stories run in, how long the whole trip lasted, and how one stop's
 * dates read. Pure, so the unit suite tests it without rendering anything.
 *
 * Every date is a calendar date (`YYYY-MM-DD`, Engineering Rule 9) and is
 * compared as text: that format sorts the same way the calendar does, and
 * there is no time zone to slip a day.
 */

export type DatedStop = {
  tripStartDate?: string | null;
  tripEndDate?: string | null;
};

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Intl output with every special space (thin U+2009, narrow no-break
 * U+202F, no-break U+00A0) made a plain one. Node's ICU and the browser's
 * disagree on these around a range's dash ("2 Oct – 28 Nov"), and these
 * labels render on the server AND in the browser (a Client Component), so
 * without this React reports a hydration mismatch on every dated trip.
 */
function plainSpaces(text: string): string {
  return text.replace(/[\u2009\u202f\u00a0]/g, " ");
}

/** formatTripRange (lib/story/story-glance.ts), safe to hydrate. */
export function formatTripSpan(
  start: string,
  end: string,
  locale: Locale,
): string | null {
  const text = formatTripRange(start, end, locale);
  return text === null ? null : plainSpaces(text);
}

function validDate(value: string | null | undefined): string | null {
  return value && CALENDAR_DATE.test(value) ? value : null;
}

/** A stop's first day: its start date, or its end date when only that is set. */
export function stopStart(stop: DatedStop): string | null {
  return validDate(stop.tripStartDate) ?? validDate(stop.tripEndDate);
}

/** A stop's last day: its end date, or its start date when only that is set. */
export function stopEnd(stop: DatedStop): string | null {
  return validDate(stop.tripEndDate) ?? validDate(stop.tripStartDate);
}

/**
 * Oldest first, the way a trip is lived. Stops without dates keep their
 * given order and go last, so a missing date never hides a story.
 */
export function sortStopsByDate<T extends DatedStop>(stops: T[]): T[] {
  return stops
    .map((stop, index) => ({ stop, index, start: stopStart(stop) }))
    .sort((a, b) => {
      if (a.start && b.start && a.start !== b.start) {
        return a.start < b.start ? -1 : 1;
      }
      if (a.start && !b.start) return -1;
      if (!a.start && b.start) return 1;
      return a.index - b.index;
    })
    .map(({ stop }) => stop);
}

/**
 * The whole trip's span: its earliest first day to its latest last day,
 * across every story given. null when none of them has a date.
 */
export function tripSpan(
  stops: DatedStop[],
): { start: string; end: string } | null {
  let start: string | null = null;
  let end: string | null = null;
  for (const stop of stops) {
    const s = stopStart(stop);
    const e = stopEnd(stop);
    if (s && (!start || s < start)) start = s;
    if (e && (!end || e > end)) end = e;
  }
  return start && end ? { start, end } : null;
}

/**
 * Newest trip first (by its latest day), so the trip just finished sits at
 * the top. Trips without any date go last, in their given order.
 */
export function sortTripsNewestFirst<T>(
  trips: T[],
  spanOf: (trip: T) => { start: string; end: string } | null,
): T[] {
  return trips
    .map((trip, index) => ({ trip, index, end: spanOf(trip)?.end ?? null }))
    .sort((a, b) => {
      if (a.end && b.end && a.end !== b.end) return a.end > b.end ? -1 : 1;
      if (a.end && !b.end) return -1;
      if (!a.end && b.end) return 1;
      return a.index - b.index;
    })
    .map(({ trip }) => trip);
}

/**
 * How a stop's dates read on the timeline: "2 Nov 2026" for one day,
 * "2–5 Nov 2026" for several, with how many days that was. null when the
 * stop has no date.
 */
export function stopDateLabel(
  stop: DatedStop,
  locale: Locale,
): { dates: string; days: number } | null {
  const start = stopStart(stop);
  const end = stopEnd(stop);
  if (!start || !end) return null;
  if (start === end || end < start) {
    return {
      dates: plainSpaces(
        new Intl.DateTimeFormat(intlLocale(locale), {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(`${start}T00:00:00Z`)),
      ),
      days: 1,
    };
  }
  return {
    dates: formatTripSpan(start, end, locale) ?? start,
    days: tripDays(start, end) ?? 1,
  };
}

/**
 * Trips (already newest first) split into year groups by the year each trip
 * ended, keeping their order. Trips without a date form one last group,
 * `year: null`.
 */
export function groupTripsByYear<T>(
  trips: T[],
  spanOf: (trip: T) => { start: string; end: string } | null,
): { year: string | null; trips: T[] }[] {
  const groups: { year: string | null; trips: T[] }[] = [];
  for (const trip of trips) {
    const year = spanOf(trip)?.end.slice(0, 4) ?? null;
    const group = groups.find((g) => g.year === year);
    if (group) group.trips.push(trip);
    else groups.push({ year, trips: [trip] });
  }
  return groups;
}

/**
 * A closed trip row's short "when": "Jul 2026", or "Jul – Aug 2026" across
 * months, in UTC so a calendar date never slips (Engineering Rule 9).
 */
export function formatTripMonths(
  start: string,
  end: string,
  locale: Locale,
): string {
  return plainSpaces(
    new Intl.DateTimeFormat(intlLocale(locale), {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).formatRange(
      new Date(`${start}T00:00:00Z`),
      new Date(`${end}T00:00:00Z`),
    ),
  );
}
