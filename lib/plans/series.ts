/**
 * Turns get_my_story_stats()'s sparse `daily` list (only days that had a
 * view) into one number per calendar day, oldest first, ending on `today`.
 * Pure and dependency-free so it is safe on the server and in tests.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's calendar date in New Zealand, as YYYY-MM-DD (the date record_story_view buckets on). */
export function nzToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Pacific/Auckland",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function shiftDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d) + days * DAY_MS);
  return shifted.toISOString().slice(0, 10);
}

export function buildDailySeries(
  daily: readonly { date: string; views: number }[],
  days: number,
  today: string,
): number[] {
  const byDate = new Map(
    daily.map((row) => [row.date.slice(0, 10), row.views]),
  );
  const series: number[] = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    series.push(byDate.get(shiftDate(today, -offset)) ?? 0);
  }
  return series;
}
