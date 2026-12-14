"use client";

import { useEffect } from "react";

const KEY_PREFIX = "kn:viewed:";

/**
 * Renders nothing. Once per browser session per story it tells /story-view
 * that this story was read (sessionStorage guards repeats, so a reload or
 * a back-and-forth does not inflate the count). Best effort: failures and
 * blocked storage are silently ignored. The server decides what counts.
 */
export function StoryViewBeacon({ storyId }: { storyId: string }) {
  useEffect(() => {
    const key = `${KEY_PREFIX}${storyId}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked: count once for this mount at most.
    }
    void fetch("/story-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storyId }),
      keepalive: true,
    }).catch(() => {});
  }, [storyId]);

  return null;
}
