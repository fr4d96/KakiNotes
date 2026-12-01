"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { SortControl } from "@/components/ui/sort-control";
import {
  DEFAULT_STORIES_SORT,
  STORIES_NATURAL_DIRECTION,
  STORIES_SORT_KEYS,
  serializeStoriesSort,
  type StoriesSort,
} from "@/lib/story/stories-sort";

/**
 * Sort control for the Stories tab. The choice lives in the `sort` URL param
 * (validated server-side by parseStoriesSort); changing it replaces the URL,
 * keeps every filter, and drops the pagination cursor so the first page
 * re-renders in the new order.
 */
export function StoriesSortControl({ sort }: { sort: StoriesSort }) {
  const t = useTranslations("stories.sort");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const isDefault =
    serializeStoriesSort(sort) === serializeStoriesSort(DEFAULT_STORIES_SORT);

  function apply(next: StoriesSort) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("cursorPublishedAt");
    params.delete("cursorId");
    if (
      serializeStoriesSort(next) === serializeStoriesSort(DEFAULT_STORIES_SORT)
    ) {
      params.delete("sort");
    } else {
      params.set("sort", serializeStoriesSort(next));
    }
    const query = params.toString();
    startTransition(() =>
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      }),
    );
  }

  const directionLabels = Object.fromEntries(
    STORIES_SORT_KEYS.map((key) => [
      key,
      { asc: t(`directions.${key}.asc`), desc: t(`directions.${key}.desc`) },
    ]),
  ) as Record<
    (typeof STORIES_SORT_KEYS)[number],
    { asc: string; desc: string }
  >;
  const keyLabel = t(`keys.${sort.key}`);
  const directionLabel = directionLabels[sort.key][sort.direction];

  return (
    <SortControl
      idPrefix="stories"
      keys={STORIES_SORT_KEYS.map((key) => ({
        value: key,
        label: t(`keys.${key}`),
      }))}
      directionLabels={directionLabels}
      naturalDirection={STORIES_NATURAL_DIRECTION}
      value={sort}
      isDefault={isDefault}
      pending={pending}
      onChange={apply}
      onReset={() => apply(DEFAULT_STORIES_SORT)}
      labels={{
        button: t("button"),
        buttonActive: t("buttonActive", {
          summary: t("summary", { key: keyLabel, direction: directionLabel }),
        }),
        title: t("title"),
        keyLabel: t("keyLabel"),
        directionLabel: t("directionLabel"),
        toggleDirection: t("toggleDirection", { direction: directionLabel }),
        announce: t("announce", { key: keyLabel, direction: directionLabel }),
        done: t("done"),
        reset: t("reset"),
      }}
    />
  );
}
