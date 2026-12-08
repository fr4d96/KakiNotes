"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * A story photo that "resolves" into place -- the app's focus-pull loading
 * (DESIGN.md, Loading): while the bytes are on their way the frame holds a
 * soft `.nf-skeleton` sheen, then the photo fades in from a slight blur and
 * scale. Under reduced motion the swap is instant.
 *
 * Visible by default, on purpose. Server-rendered story pages ship the <img>
 * in the HTML, and it can finish loading before React hydrates (when onLoad
 * would be missed) or with JavaScript off entirely. So the first render --
 * the server's, and the client's first paint -- shows the image plainly;
 * only once mounted, and only if the image is genuinely still loading, does
 * it switch to the sheen. A photo can never be stranded invisible (DESIGN.md:
 * never a reveal whose resting state is invisible). useLayoutEffect makes
 * that switch before the browser paints, so a still-loading image never
 * flashes in before its sheen.
 *
 * The sheen is also drawn UNDER the image in that first render ("pending"),
 * so a server-rendered page shows it from the very first paint, before
 * React hydrates: the photo, still visible, paints over it as its bytes
 * arrive. Once mounted the pending state resolves straight away, to
 * "settled" (already loaded -- the sheen goes) or "loading".
 *
 * `placeholderSrc` (optional) is a small, fast version of the same photo --
 * e.g. the story card's 4:3 copy, which a reader who tapped in from a card
 * already has in memory -- drawn blurred under the real photo until it
 * arrives, so the frame shows the picture at once instead of a blank sheen.
 * It is decorative (alt="", aria-hidden) and goes once the photo is in.
 *
 * `reserveClassName` gives an image with no intrinsic box yet (an auto-height
 * inline photo) something to hold the sheen while loading, e.g.
 * "aspect-video"; it is dropped once the real image takes over.
 */
export function ResolvingImage({
  src,
  srcSet,
  sizes,
  alt,
  className = "",
  wrapperClassName = "relative block",
  reserveClassName = "",
  loadingLabel,
  loading,
  fetchPriority,
  draggable,
  onError,
  placeholderSrc,
  placeholderSrcSet,
  placeholderSizes,
}: {
  src: string;
  /** Optional responsive sources, e.g. the card sizes (cardPhotoSrcSet()). */
  srcSet?: string;
  /** How wide the image is drawn, so the browser can pick from srcSet. */
  sizes?: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  reserveClassName?: string;
  /** Accessible name of the placeholder, e.g. "Loading image". */
  loadingLabel: string;
  loading?: "lazy" | "eager";
  /** "high" for the page's lead photo, so the browser fetches it first. */
  fetchPriority?: "high" | "low" | "auto";
  draggable?: boolean;
  onError?: () => void;
  /** A small version of the same photo, shown blurred while it loads. */
  placeholderSrc?: string;
  placeholderSrcSet?: string;
  placeholderSizes?: string;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  // "pending": first render (server, and the client's first paint) -- image
  //   drawn normally, sheen (and placeholder) underneath it.
  // "settled": draw the image normally, nothing under it (it has loaded).
  // "loading": it is still downloading -- sheen up, image held back.
  const [phase, setPhase] = useState<"pending" | "settled" | "loading">(
    "pending",
  );
  const [fading, setFading] = useState(false);

  useLayoutEffect(() => {
    const img = imgRef.current;
    // `complete` is true once the browser is done with the image either way
    // -- loaded OR failed -- so only a genuinely in-flight image gets the
    // sheen; one that already failed is never left shimmering forever.
    // (React's onLoad cannot report an image that settled before hydration;
    // this is the image's own state, read straight off the element.)
    setPhase(img && !img.complete ? "loading" : "settled");
  }, [src]);

  const isLoading = phase === "loading";
  const showUnderlay = phase !== "settled";

  return (
    <span className={wrapperClassName}>
      {showUnderlay && (
        <span
          role="status"
          aria-label={loadingLabel}
          className="nf-skeleton absolute inset-0 rounded-[inherit]"
        />
      )}
      {showUnderlay && placeholderSrc && (
        // eslint-disable-next-line @next/next/no-img-element -- see below
        <img
          src={placeholderSrc}
          srcSet={placeholderSrcSet}
          sizes={placeholderSrcSet ? placeholderSizes : undefined}
          alt=""
          aria-hidden="true"
          data-placeholder=""
          loading={loading}
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full scale-105 object-cover blur-md"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- signed or public-bucket URLs, not a Next/Image source */}
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt={alt}
        loading={loading}
        fetchPriority={fetchPriority}
        draggable={draggable}
        decoding="async"
        onLoad={() => {
          if (phase === "loading") {
            setFading(true);
            setPhase("settled");
          }
        }}
        onError={() => {
          setPhase("settled");
          onError?.();
        }}
        className={`relative ${className} ${
          isLoading
            ? `${reserveClassName} scale-[1.03] opacity-0 blur-sm`
            : "scale-100 opacity-100 blur-none"
        } ${
          fading || isLoading
            ? "transition-[opacity,filter,transform] duration-500 ease-out motion-reduce:transition-none"
            : ""
        }`}
      />
    </span>
  );
}
