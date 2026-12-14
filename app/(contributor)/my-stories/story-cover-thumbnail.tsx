"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { StoryCoverFallback } from "@/components/story/story-cover-fallback";
import { ResolvingImage } from "@/components/ui/resolving-image";
import { cardPhotoSrc, cardPhotoSrcSet } from "@/lib/story/card-photo-size";
import {
  forgetPreviewUrl,
  getPreviewUrl,
} from "@/lib/story/preview-url-client";

// URLs come from lib/story/preview-url-client.ts, which keeps its own short
// cache (below the signed URL's 120 s life), de-duplicates ids already on the
// wire, and folds every id asked for in one tick into ONE
// mintPreviewUrlsAction() call. This used to call mintPreviewUrlAction() per
// thumbnail: Next runs a page's Server Actions one at a time, so a screen of
// N covers (Trips draws a trip cover, its stops and the loose strip at once)
// waited on N round trips in a row before the last photo could start.

// Mirrors what this component has already resolved, so a remount (My
// Stories switching grid/list) paints the photo on its first render instead
// of flashing the shimmer for a tick. Same 90 s life as preview-url-client's
// own cache, safely under the signed URL's 120 s; dropped on an image error.
const PREVIEW_URL_TTL_MS = 90_000;
const cachedUrls = new Map<string, { url: string; at: number }>();

/** A still-fresh URL already resolved here, or null: never starts a request. */
function getCachedPreviewUrl(mediaId: string): string | null {
  const hit = cachedUrls.get(mediaId);
  if (!hit) return null;
  if (Date.now() - hit.at > PREVIEW_URL_TTL_MS) {
    cachedUrls.delete(mediaId);
    return null;
  }
  return hit.url;
}

function fetchPreviewUrl(mediaId: string): Promise<string | null> {
  return getPreviewUrl(mediaId).then((result) => {
    if ("url" in result) {
      cachedUrls.set(mediaId, { url: result.url, at: Date.now() });
      return result.url;
    }
    return null;
  });
}

/**
 * Lazily mints a short-lived signed preview URL for a story's cover image,
 * same two-step authorize-then-mint pattern as ImageUploadManager's
 * thumbnails (see mintPreviewUrlsAction's own comment) -- the private
 * storage path is never sent to the browser directly.
 */
export function StoryCoverThumbnail({
  mediaId,
  altText,
  fallbackSizes = "(min-width: 640px) 33vw, 50vw",
}: {
  mediaId: string | null;
  altText: string | null;
  /**
   * How wide the cover is drawn: picks the card copy for a photo and sizes
   * the no-cover illustration. Small tiles pass their own.
   */
  fallbackSizes?: string;
}) {
  const t = useTranslations("editor.images");
  const [url, setUrl] = useState<string | null>(() =>
    mediaId ? getCachedPreviewUrl(mediaId) : null,
  );
  const [prevMediaId, setPrevMediaId] = useState(mediaId);
  const [hasRetried, setHasRetried] = useState(false);

  // Adjust state during render (not in an effect) when mediaId changes --
  // see https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes.
  if (mediaId !== prevMediaId) {
    setPrevMediaId(mediaId);
    setUrl(mediaId ? getCachedPreviewUrl(mediaId) : null);
    setHasRetried(false);
  }

  useEffect(() => {
    if (!mediaId || getCachedPreviewUrl(mediaId)) return;
    let cancelled = false;
    fetchPreviewUrl(mediaId).then((resolvedUrl) => {
      if (!cancelled && resolvedUrl) setUrl(resolvedUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [mediaId]);

  if (!mediaId) {
    return (
      <div className="relative h-full w-full bg-surface-muted">
        <StoryCoverFallback sizes={fallbackSizes} />
      </div>
    );
  }

  // Loading reads as the app's own "focus pull" (DESIGN.md, Loading): the
  // frame holds a soft .nf-skeleton sheen while the signed URL is minted,
  // and ResolvingImage keeps that same sheen up while the bytes arrive, then
  // resolves the photo in from a slight blur. No spinner: the shape is
  // known, only the pixels are missing.
  if (!url) {
    return (
      <div
        role="status"
        aria-label={t("loading")}
        className="nf-skeleton h-full w-full rounded-none"
      />
    );
  }

  return (
    <ResolvingImage
      key={url}
      // A Drive photo asks the proxy for its small card copy (640 or 1080
      // wide, a few dozen KB) instead of the full 1500x2000 derivative; a
      // Supabase signed URL passes through unchanged.
      src={cardPhotoSrc(url, 640)}
      srcSet={cardPhotoSrcSet(url)}
      sizes={fallbackSizes}
      alt={altText ?? ""}
      loadingLabel={t("loading")}
      loading="lazy"
      wrapperClassName="relative block h-full w-full overflow-hidden bg-surface-muted"
      className="h-full w-full object-cover"
      onError={() => {
        // The cached URL can occasionally have expired server-side
        // (PREVIEW_URL_TTL_MS is a conservative estimate, not a guarantee)
        // -- retry once with a freshly minted URL before giving up.
        if (!mediaId || hasRetried) return;
        setHasRetried(true);
        cachedUrls.delete(mediaId);
        forgetPreviewUrl(mediaId);
        setUrl(null);
        fetchPreviewUrl(mediaId).then((resolvedUrl) => {
          if (resolvedUrl) setUrl(resolvedUrl);
        });
      }}
    />
  );
}
