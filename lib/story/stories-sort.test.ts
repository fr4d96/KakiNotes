import { describe, expect, it } from "vitest";
import {
  DEFAULT_STORIES_SORT,
  STORIES_NATURAL_DIRECTION,
  STORIES_SORT_KEYS,
  parseStoriesSort,
  sortStories,
} from "./stories-sort";
import {
  MY_STORIES_SORT_KEYS,
  NATURAL_DIRECTION,
  sortMyStories,
} from "./my-stories-sort";

const stories = [
  { title: "Banana", published_at: "2025-02-01T00:00:00Z", trip_year: 2023 },
  { title: "apple", published_at: "2025-03-01T00:00:00Z", trip_year: null },
  { title: "Cherry", published_at: "2025-01-01T00:00:00Z", trip_year: 2024 },
];

describe("parseStoriesSort", () => {
  it("accepts allowlisted values", () => {
    expect(parseStoriesSort("title:asc")).toEqual({
      key: "title",
      direction: "asc",
    });
  });
  it("falls back to the default for anything else", () => {
    for (const bad of [
      undefined,
      "",
      "title",
      "title:up",
      "x:asc",
      "title:asc:1",
    ])
      expect(parseStoriesSort(bad)).toEqual(DEFAULT_STORIES_SORT);
    expect(parseStoriesSort(["tripYear:asc", "x"])).toEqual({
      key: "tripYear",
      direction: "asc",
    });
  });
});

describe("sortStories", () => {
  const titles = (s: typeof stories) => s.map((x) => x.title);
  it("sorts by published date", () => {
    expect(
      titles(
        sortStories(stories, { key: "published", direction: "desc" }, "en"),
      ),
    ).toEqual(["apple", "Banana", "Cherry"]);
    expect(
      titles(
        sortStories(stories, { key: "published", direction: "asc" }, "en"),
      ),
    ).toEqual(["Cherry", "Banana", "apple"]);
  });
  it("sorts by title, case-insensitively", () => {
    expect(
      titles(sortStories(stories, { key: "title", direction: "asc" }, "en")),
    ).toEqual(["apple", "Banana", "Cherry"]);
  });
  it("puts stories with no trip year last in both directions", () => {
    for (const direction of ["asc", "desc"] as const) {
      const out = sortStories(stories, { key: "tripYear", direction }, "en");
      expect(out[2].title).toBe("apple");
    }
  });
  it("does not mutate its input", () => {
    const copy = [...stories];
    sortStories(stories, { key: "title", direction: "desc" }, "en");
    expect(stories).toEqual(copy);
  });
});

describe("matches My Stories", () => {
  it("offers the same sorts, in the same order, after its own newest key", () => {
    expect(STORIES_SORT_KEYS.slice(1)).toEqual(MY_STORIES_SORT_KEYS.slice(1));
    expect(STORIES_SORT_KEYS[0]).toBe("published");
    expect(MY_STORIES_SORT_KEYS[0]).toBe("updated");
    for (const key of STORIES_SORT_KEYS.slice(1))
      expect(STORIES_NATURAL_DIRECTION[key]).toBe(
        NATURAL_DIRECTION[key as keyof typeof NATURAL_DIRECTION],
      );
  });

  it("accepts the trip date and trip month sorts in the URL", () => {
    expect(parseStoriesSort("tripMonth:asc")).toEqual({
      key: "tripMonth",
      direction: "asc",
    });
    expect(parseStoriesSort("tripDate:desc")).toEqual({
      key: "tripDate",
      direction: "desc",
    });
  });

  it("orders the same stories the same way on both lists", () => {
    const rows = [
      { id: "jun24", title: "B", trip: "2024-06-10" },
      { id: "jan25", title: "A", trip: "2025-01-03" },
      { id: "dec23", title: "C", trip: "2023-12-24" },
      { id: "none", title: "D", trip: null },
    ];
    const pub = rows.map((r) => ({
      ...r,
      published_at: "2026-01-01T00:00:00Z",
      trip_year: r.trip ? Number(r.trip.slice(0, 4)) : null,
      trip_start_date: r.trip,
    }));
    const mine = rows.map((r) => ({
      ...r,
      updated_at: "2026-01-01T00:00:00Z",
      trip_start_date: r.trip,
    }));
    for (const key of ["title", "tripDate", "tripYear", "tripMonth"] as const)
      for (const direction of ["asc", "desc"] as const)
        expect(
          sortStories(pub, { key, direction }, "en").map((r) => r.id),
        ).toEqual(
          sortMyStories(mine, { key, direction }, "en").map((r) => r.id),
        );
    expect(
      sortStories(pub, { key: "tripMonth", direction: "asc" }, "en").map(
        (r) => r.id,
      ),
    ).toEqual(["jan25", "jun24", "dec23", "none"]);
  });
});
