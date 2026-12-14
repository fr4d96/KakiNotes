import { describe, expect, it } from "vitest";
import { FREE_IMAGES_PER_STORY, FREE_STORY_LIMIT } from "@/lib/plans/constants";
import { MAX_IMAGES_PER_REVISION } from "@/lib/story/image-validation";
import { pdfImportPageNumbersSchemaFor } from "@/lib/validation/pdf-import";
import {
  isImageLimitError,
  isProRequiredError,
  isStoryLimitError,
  planErrorKey,
  planErrorMessage,
} from "./errors";
import {
  FALLBACK_FREE_PLAN,
  remainingImageSlots,
  storyLimitState,
} from "./limits";
import { parseMyPlan } from "./schema";
import { buildDailySeries } from "./series";

const row = {
  plan: "free",
  pro_until: null,
  is_staff: false,
  stories_owned: 3,
  story_limit: 20,
  images_per_story_limit: 12,
};

describe("plan constants", () => {
  it("keeps the old image cap export in step with the free limit", () => {
    expect(FREE_STORY_LIMIT).toBe(20);
    expect(FREE_IMAGES_PER_STORY).toBe(12);
    expect(MAX_IMAGES_PER_REVISION).toBe(FREE_IMAGES_PER_STORY);
  });
});

describe("parseMyPlan", () => {
  it("parses the single row get_my_plan returns", () => {
    expect(parseMyPlan([row])).toEqual({
      plan: "free",
      proUntil: null,
      isStaff: false,
      storiesOwned: 3,
      storyLimit: 20,
      imagesPerStoryLimit: 12,
    });
  });

  it("keeps null limits as unlimited", () => {
    const plan = parseMyPlan([
      {
        ...row,
        plan: "pro",
        story_limit: null,
        images_per_story_limit: null,
        pro_until: "2027-01-01T00:00:00Z",
      },
    ]);
    expect(plan?.storyLimit).toBeNull();
    expect(plan?.imagesPerStoryLimit).toBeNull();
    expect(plan?.proUntil).toBe("2027-01-01T00:00:00Z");
  });

  it("rejects malformed rows", () => {
    expect(parseMyPlan([])).toBeNull();
    expect(parseMyPlan([{ ...row, plan: "gold" }])).toBeNull();
    expect(parseMyPlan([{ ...row, stories_owned: -1 }])).toBeNull();
  });
});

describe("plan error mapping", () => {
  it("maps WHV20 / WHV21 / WHV22", () => {
    expect(planErrorKey({ code: "WHV20" })).toBe("storyLimitReached");
    expect(planErrorKey({ code: "WHV21" })).toBe("imageLimitReached");
    expect(planErrorKey({ code: "WHV22" })).toBe("proRequired");
    expect(isStoryLimitError({ code: "WHV20" })).toBe(true);
    expect(isImageLimitError({ code: "WHV21" })).toBe(true);
    expect(isProRequiredError({ code: "WHV22" })).toBe(true);
  });

  it("ignores everything else", () => {
    expect(planErrorKey({ code: "23505" })).toBeNull();
    expect(planErrorKey(new Error("x"))).toBeNull();
    expect(planErrorKey(null)).toBeNull();
    expect(planErrorKey({ code: "toString" })).toBeNull();
  });

  it("passes the right limit to the translator", () => {
    const seen: [string, number][] = [];
    const t = (key: string, v: { limit: number }) => {
      seen.push([key, v.limit]);
      return key;
    };
    expect(planErrorMessage({ code: "WHV20" }, t as never)).toBe(
      "storyLimitReached",
    );
    planErrorMessage({ code: "WHV21" }, t as never);
    expect(seen).toEqual([
      ["storyLimitReached", 20],
      ["imageLimitReached", 12],
    ]);
    expect(planErrorMessage(new Error("x"), t as never)).toBeNull();
  });
});

describe("storyLimitState", () => {
  it("never warns or blocks on an unknown count (the fallback plan)", () => {
    expect(storyLimitState(FALLBACK_FREE_PLAN)).toEqual({ kind: "ok" });
    expect(FALLBACK_FREE_PLAN.storiesOwned).toBeNull();
  });
  it("is unlimited when there is no limit", () => {
    expect(storyLimitState({ storiesOwned: 99, storyLimit: null })).toEqual({
      kind: "unlimited",
    });
  });
  it("only warns from 15 and blocks at the limit", () => {
    expect(storyLimitState({ storiesOwned: 14, storyLimit: 20 }).kind).toBe(
      "ok",
    );
    expect(storyLimitState({ storiesOwned: 15, storyLimit: 20 }).kind).toBe(
      "near",
    );
    expect(storyLimitState({ storiesOwned: 20, storyLimit: 20 })).toEqual({
      kind: "reached",
      owned: 20,
      limit: 20,
    });
  });
});

describe("plan-aware image limit", () => {
  it("counts remaining slots, unlimited as Infinity", () => {
    expect(remainingImageSlots(12, 10)).toBe(2);
    expect(remainingImageSlots(12, 15)).toBe(0);
    expect(remainingImageSlots(null, 500)).toBe(Number.POSITIVE_INFINITY);
    expect(remainingImageSlots(undefined, 11)).toBe(1);
  });

  it("sizes the PDF page-selection schema to the limit", () => {
    const thirteen = Array.from({ length: 13 }, (_, i) => i + 1);
    expect(pdfImportPageNumbersSchemaFor(12).safeParse(thirteen).success).toBe(
      false,
    );
    expect(
      pdfImportPageNumbersSchemaFor(null).safeParse(thirteen).success,
    ).toBe(true);
    expect(pdfImportPageNumbersSchemaFor(null).safeParse([]).success).toBe(
      false,
    );
  });
});

describe("buildDailySeries", () => {
  it("fills missing days with zero, oldest first", () => {
    expect(
      buildDailySeries(
        [
          { date: "2026-12-12", views: 2 },
          { date: "2026-12-14", views: 5 },
        ],
        4,
        "2026-12-14",
      ),
    ).toEqual([0, 2, 0, 5]);
  });
});
