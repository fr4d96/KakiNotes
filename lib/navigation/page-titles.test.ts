import { describe, expect, it } from "vitest";
import en from "@/i18n/messages/en.json";
import zhCN from "@/i18n/messages/zh-CN.json";
import {
  isAuthPage,
  pageBack,
  pageBarTitleKey,
  pageTitleKey,
} from "./page-titles";

function lookup(messages: unknown, key: string): unknown {
  return key
    .split(".")
    .reduce<unknown>(
      (node, part) =>
        node && typeof node === "object"
          ? (node as Record<string, unknown>)[part]
          : undefined,
      messages,
    );
}

describe("pageTitleKey", () => {
  it("names label pages, with or without the country prefix", () => {
    expect(pageTitleKey("/my-stories")).toBe("myStories.title");
    expect(pageTitleKey("/stories")).toBe("stories.title");
    expect(pageTitleKey("/cn/stories")).toBe("stories.title");
    expect(pageTitleKey("/my-stories/")).toBe("myStories.title");
  });

  it("leaves pages whose heading IS the content on the wordmark", () => {
    for (const path of [
      "/",
      "/cn",
      "/stories/some-story-slug",
      "/contributors/some-contributor",
      "/stories/2f1c0000-0000-4000-8000-000000000000/edit",
      "/reset-password",
      null,
    ]) {
      expect(pageTitleKey(path)).toBeNull();
    }
  });

  it("only points at keys that exist in every language", () => {
    const paths = [
      "/stories",
      "/contributors",
      "/costs",
      "/about",
      "/privacy",
      "/terms",
      "/community-guidelines",
      "/copyright",
      "/sign-in",
      "/sign-up",
      "/forgot-password",
      "/my-stories",
      "/my-stories/map",
      "/my-photos",
      "/notifications",
      "/account",
      "/stories/new",
      "/stories/new/import",
      "/cn/costs",
    ];
    for (const path of paths) {
      const key = pageTitleKey(path)!;
      expect(key, path).toBeTruthy();
      expect(typeof lookup(en, key), `${path} en`).toBe("string");
      expect(typeof lookup(zhCN, key), `${path} zh-CN`).toBe("string");
    }
  });
});

describe("pageBack", () => {
  it("sends a sub-page back to its parent, keeping the country prefix", () => {
    expect(pageBack("/my-photos")).toEqual({
      href: "/my-stories",
      labelKey: "myStories.title",
    });
    expect(pageBack("/cn/forgot-password/")).toEqual({
      href: "/cn/sign-in",
      labelKey: "auth.signIn.title",
    });
  });

  it("gives top-level pages no back arrow", () => {
    expect(pageBack("/my-stories")).toBeNull();
    // Folders is a tab now, not a page under My Stories.
    expect(pageBack("/my-stories/map")).toBeNull();
    expect(pageBack("/stories")).toBeNull();
    expect(pageBack(null)).toBeNull();
  });
});

describe("pageBack for a story's own pages", () => {
  it("goes back from edit and preview, falling back to My Stories", () => {
    for (const path of ["/stories/abc-123/edit", "/stories/abc-123/preview"]) {
      expect(pageBack(path)).toEqual({
        href: "/my-stories",
        labelKey: "myStories.title",
        history: true,
      });
    }
  });

  it("always goes back from a published story to the Stories list", () => {
    expect(pageBack("/cn/stories/queenstown-winter-8516669f")).toEqual({
      href: "/cn/stories",
      labelKey: "stories.title",
      history: true,
      backOnlyFromHref: true,
    });
  });

  it("leaves the new-story flow and other story routes alone", () => {
    expect(pageBack("/stories/new")?.history).toBeUndefined();
    expect(pageBack("/stories/new/import")).toEqual({
      href: "/stories/new",
      labelKey: "nav.newStory",
    });
    expect(pageBack("/stories/abc-123/export")).toBeNull();
  });
});

describe("a journey's own page", () => {
  // Only reachable from its folder's journey icon, so back is the folders.
  it("keeps Journey map in the bar and goes back to the folders", () => {
    expect(pageTitleKey("/my-stories/journey/abc-123")).toBe("myJourney.title");
    expect(pageBack("/my-stories/journey/abc-123")).toEqual({
      href: "/my-stories/map",
      labelKey: "storyFolders.title",
    });
  });

  it("leaves the Journey map tab itself without a back arrow", () => {
    expect(pageBack("/my-stories/journey")).toBeNull();
  });

  it("gives China's Costs page its own title, never the working-holiday one", () => {
    expect(pageTitleKey("/cn/costs")).toBe("countryContent.china.costsTitle");
    expect(pageTitleKey("/costs")).toBe("costs.title");
    expect(pageTitleKey("/cn/stories")).toBe("stories.title");
  });
});

describe("pageBarTitleKey", () => {
  it("gives long titles a short bar label, for both countries", () => {
    expect(pageBarTitleKey("/costs")).toBe("barTitles.costs");
    expect(pageBarTitleKey("/cn/costs")).toBe("barTitles.costs");
    expect(pageBarTitleKey("/stories/new")).toBe("barTitles.newStory");
    expect(pageBarTitleKey("/about")).toBe("barTitles.about");
  });

  it("keeps a title that already fits", () => {
    expect(pageBarTitleKey("/my-stories")).toBe("myStories.title");
    expect(pageBarTitleKey("/settings")).toBe("settings.title");
    expect(pageBarTitleKey("/stories/some-slug")).toBeNull();
  });

  // The 2026-11-18 header audit: a bar title has ~125px signed out and
  // ~160px signed in on an iPhone 17 (20px, black weight). A character
  // budget stands in for that width: 13 Latin characters, or 7 CJK ones
  // (each about twice as wide).
  it("fits every bar title in the phone top bar, in every language", () => {
    const paths = [
      "/stories",
      "/contributors",
      "/costs",
      "/cn/costs",
      "/about",
      "/settings",
      "/privacy",
      "/terms",
      "/community-guidelines",
      "/copyright",
      "/sign-in",
      "/sign-up",
      "/forgot-password",
      "/my-stories",
      "/my-stories/map",
      "/my-stories/journey/abc",
      "/my-photos",
      "/notifications",
      "/affirmations",
      "/account",
      "/stories/new",
      "/stories/new/import",
    ];
    const tooLong: string[] = [];
    for (const [locale, messages] of [
      ["en", en],
      ["zh-CN", zhCN],
    ] as const) {
      for (const path of paths) {
        const key = pageBarTitleKey(path)!;
        const value = lookup(messages, key);
        expect(typeof value, `${locale} ${key}`).toBe("string");
        const width = [...(value as string)].reduce(
          (sum, ch) => sum + (/[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 2 : 1),
          0,
        );
        if (width > 14) tooLong.push(`${locale} ${path}: ${value}`);
      }
    }
    expect(tooLong).toEqual([]);
  });
});

describe("isAuthPage", () => {
  it("is true only on the sign-in screens", () => {
    for (const path of [
      "/sign-in",
      "/sign-up",
      "/forgot-password",
      "/reset-password",
    ]) {
      expect(isAuthPage(path)).toBe(true);
    }
    for (const path of ["/", "/costs", "/settings", null]) {
      expect(isAuthPage(path)).toBe(false);
    }
  });
});
