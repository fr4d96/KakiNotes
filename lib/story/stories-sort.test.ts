import { describe, expect, it } from "vitest";
import {
  DEFAULT_STORIES_SORT,
  parseStoriesSort,
  sortStories,
} from "./stories-sort";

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
