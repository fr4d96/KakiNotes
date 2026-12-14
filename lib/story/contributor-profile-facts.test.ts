import { describe, expect, it } from "vitest";
import {
  bannerCovers,
  contributorRegions,
  rankByFrequency,
  regionCounts,
  tagCounts,
  yearSpan,
} from "./contributor-profile-facts";

describe("contributorRegions", () => {
  it("localizes names and drops malformed entries", () => {
    const regions = [
      { name: "Otago", name_zh_cn: "奥塔哥" },
      { name: "My farm road", name_zh_cn: null },
      { name: "" },
      "Canterbury",
      null,
    ];
    expect(contributorRegions(regions, "zh-CN")).toEqual([
      { key: "Otago", label: "奥塔哥" },
      { key: "My farm road", label: "My farm road" },
    ]);
    expect(contributorRegions(regions, "en")[0]).toEqual({
      key: "Otago",
      label: "Otago",
    });
    expect(contributorRegions("nope", "en")).toEqual([]);
  });
});

describe("tagCounts / regionCounts", () => {
  const stories = [
    {
      tags: ["Fruit picking", "Hostels", "Fruit picking"],
      regions: [
        { region_name: "Otago" },
        { region_name: "Otago", destination_name: "Wanaka" },
      ],
    },
    { tags: ["Fruit picking", 7], regions: [{ region_name: "Canterbury" }] },
    { tags: null, regions: "bad" },
  ];

  it("counts each story at most once per value", () => {
    expect(Object.fromEntries(tagCounts(stories))).toEqual({
      "Fruit picking": 2,
      Hostels: 1,
    });
    expect(Object.fromEntries(regionCounts(stories))).toEqual({
      Otago: 1,
      Canterbury: 1,
    });
  });
});

describe("rankByFrequency", () => {
  it("puts the most frequent first and keeps incoming order for ties", () => {
    const counts = new Map([
      ["c", 3],
      ["a", 1],
      ["d", 1],
    ]);
    expect(
      rankByFrequency(["a", "b", "c", "d", "e"], (x) => x, counts),
    ).toEqual(["c", "a", "d", "b", "e"]);
  });

  it("never adds or drops an item", () => {
    const counts = new Map([["not-in-list", 9]]);
    expect(rankByFrequency(["x", "y"], (x) => x, counts)).toEqual(["x", "y"]);
  });
});

describe("yearSpan", () => {
  it("shows one year, or a range from the oldest to the newest", () => {
    expect(yearSpan([2024])).toEqual({ label: "2024", count: 1 });
    expect(yearSpan([2025, 2022, 2023])).toEqual({
      label: "2022–25",
      count: 3,
    });
  });

  it("keeps both years whole across a century", () => {
    expect(yearSpan([1999, 2001])?.label).toBe("1999–2001");
  });

  it("is null without years", () => {
    expect(yearSpan([])).toBeNull();
    expect(yearSpan(null)).toBeNull();
  });
});

describe("bannerCovers", () => {
  it("takes up to three distinct covers, skipping stories without one", () => {
    expect(bannerCovers([null, "/a", "/a", "/b", null, "/c", "/d"])).toEqual([
      "/a",
      "/b",
      "/c",
    ]);
    expect(bannerCovers([null])).toEqual([]);
  });
});
