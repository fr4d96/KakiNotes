import { describe, expect, it } from "vitest";
import {
  formatTripMonths,
  formatTripSpan,
  groupTripsByYear,
  sortStopsByDate,
  sortTripsNewestFirst,
  stopDateLabel,
  tripSpan,
} from "./trip-timeline";

const stop = (
  id: string,
  tripStartDate: string | null,
  tripEndDate: string | null = null,
) => ({ id, tripStartDate, tripEndDate });

describe("sortStopsByDate", () => {
  it("runs oldest first and keeps undated stops last, in their given order", () => {
    const sorted = sortStopsByDate([
      stop("undated-a", null),
      stop("dec", "2026-12-01"),
      stop("undated-b", null),
      stop("nov", "2026-11-02", "2026-11-05"),
    ]);
    expect(sorted.map((s) => s.id)).toEqual([
      "nov",
      "dec",
      "undated-a",
      "undated-b",
    ]);
  });

  it("places a stop with only an end date by that date", () => {
    const sorted = sortStopsByDate([
      stop("dec", "2026-12-01"),
      { id: "end-only", tripStartDate: null, tripEndDate: "2026-11-20" },
    ]);
    expect(sorted.map((s) => s.id)).toEqual(["end-only", "dec"]);
  });

  it("ignores a date that is not a calendar date", () => {
    const sorted = sortStopsByDate([
      stop("bad", "soon"),
      stop("good", "2026-01-01"),
    ]);
    expect(sorted.map((s) => s.id)).toEqual(["good", "bad"]);
  });
});

describe("tripSpan", () => {
  it("spans the earliest first day to the latest last day", () => {
    expect(
      tripSpan([
        stop("a", "2026-11-10", "2026-11-12"),
        stop("b", "2026-11-02"),
        stop("c", "2026-11-20", "2026-11-28"),
        stop("d", null),
      ]),
    ).toEqual({ start: "2026-11-02", end: "2026-11-28" });
  });

  it("is null when nothing has a date", () => {
    expect(tripSpan([stop("a", null)])).toBeNull();
  });
});

describe("sortTripsNewestFirst", () => {
  it("puts the most recently finished trip first and undated trips last", () => {
    const trips = [
      { id: "old", span: { start: "2025-01-01", end: "2025-02-01" } },
      { id: "none", span: null },
      { id: "new", span: { start: "2026-10-01", end: "2026-11-01" } },
    ];
    expect(sortTripsNewestFirst(trips, (t) => t.span).map((t) => t.id)).toEqual(
      ["new", "old", "none"],
    );
  });
});

describe("stopDateLabel", () => {
  it("reads one day as a single date", () => {
    expect(stopDateLabel(stop("a", "2026-11-02"), "en")).toEqual({
      dates: "2 Nov 2026",
      days: 1,
    });
  });

  it("reads several days as a range with the day count", () => {
    const label = stopDateLabel(stop("a", "2026-11-02", "2026-11-05"), "en");
    expect(label?.days).toBe(4);
    expect(label?.dates).toMatch(/2.+5 Nov 2026/);
  });

  it("is null without a date", () => {
    expect(stopDateLabel(stop("a", null), "en")).toBeNull();
  });
});

describe("groupTripsByYear", () => {
  it("groups by the year each trip ended, keeping order, undated last", () => {
    const trips = [
      { id: "a", span: { start: "2026-10-01", end: "2026-11-01" } },
      { id: "b", span: { start: "2025-12-20", end: "2026-01-03" } },
      { id: "c", span: { start: "2025-03-01", end: "2025-03-04" } },
      { id: "d", span: null },
    ];
    expect(
      groupTripsByYear(trips, (t) => t.span).map((g) => [
        g.year,
        g.trips.map((t) => t.id),
      ]),
    ).toEqual([
      ["2026", ["a", "b"]],
      ["2025", ["c"]],
      [null, ["d"]],
    ]);
  });
});

describe("formatTripMonths", () => {
  it("reads one month once, and a span across months as a range", () => {
    expect(formatTripMonths("2026-07-28", "2026-07-30", "en")).toBe("Jul 2026");
    expect(formatTripMonths("2026-07-28", "2026-08-03", "en")).toMatch(
      /Jul.+Aug 2026/,
    );
  });
});

describe("server and browser agree", () => {
  // Node's ICU puts thin spaces around a range's dash; the browser may not.
  it("never returns a special space in a label", () => {
    const special = /[\u2009\u202f\u00a0]/;
    expect(formatTripSpan("2026-10-02", "2026-11-28", "en")).not.toMatch(
      special,
    );
    expect(
      stopDateLabel(stop("a", "2026-10-02", "2026-11-28"), "en")?.dates,
    ).not.toMatch(special);
    expect(formatTripMonths("2026-07-28", "2026-08-03", "en")).not.toMatch(
      special,
    );
  });
});
