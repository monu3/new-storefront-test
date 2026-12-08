'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { CategoryGlyph } from './demo-art';

/**
 * An image that degrades to a placeholder instead of a broken-image icon.
 *
 * <p><b>Why this exists.</b> Every theme section rendered a bare `<img>` with no error path, so a
 * shop whose asset had been deleted, whose Cloudinary URL had expired, or whose logo pointed at a
 * host that no longer answered produced the browser's broken-image glyph on the storefront. The
 * renderer already had a carefully written placeholder for *missing* images; it simply had no path
 * for images that are present but fail, which is the common case for anything uploaded and later
 * removed.
 *
 * <p><b>Why `onError` alone is not enough.</b> This was the second, subtler half of the bug. The
 * server emits `<img>`; the browser starts fetching it while the page is still parsing, and a URL
 * that fails immediately — a deleted asset, or a host that does not resolve — errors *before*
 * React has hydrated and attached the handler. `onError` therefore never fires, and the broken
 * glyph stays on screen forever. So the mount effect re-checks the element: a *complete* image with
 * zero natural width has already failed, whether or not anybody was listening at the time.
 *
 * <p>A client component because both of those only exist in the browser. That is a real cost:
 * these sections are otherwise server-rendered. It is bounded — this component is a leaf with one
 * piece of state, and the surrounding page still renders on the server.
 *
 * <p>Both apps consume it. The Next storefront treats it as a client boundary; the Vite console's
 * theme preview ignores the directive and renders it as an ordinary component, which is what keeps
 * the preview and the live storefront showing the same thing.
 */
export function SafeImage({
  src,
  alt = '',
  className = 'h-full w-full object-cover',
  fallbackClassName = 'flex h-full w-full items-center justify-center bg-muted text-xs text-muted-foreground',
  fallbackLabel = 'No image',
  loading = 'lazy',
  fallback,
}: {
  src?: string | null;
  alt?: string;
  className?: string;
  fallbackClassName?: string;
  fallbackLabel?: string;
  loading?: 'lazy' | 'eager';
  /** A richer placeholder than the label, e.g. a product's monogram. */
  fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = ref.current;
    if (!img) return;

    // An image that finished loading with no intrinsic width has already failed, and it did so
    // before this handler existed. Without this check the placeholder is unreachable for exactly
    // the failure case it was written for.
    if (img.complete && img.naturalWidth === 0) {
      setFailed(true);
    }
  }, [src]);

  if (!src || failed) {
    if (fallback) return <>{fallback}</>;
    return (
      <div className={fallbackClassName} role="img" aria-label={alt || fallbackLabel}>
        {/* The label is inside a role="img" wrapper so a screen reader announces something
            meaningful rather than reading CSS-coloured empty space. */}
        <span aria-hidden>{fallbackLabel}</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={loading}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}


/** Up to two initials from a name, skipping numbers and punctuation: "Himalayan Masala #499" → "HM". */
function initials(name: string): string {
  const words = name.split(/\s+/).filter((w) => /^[\p{L}]/u.test(w));
  return (words.slice(0, 2).map((w) => w[0]).join('') || name.slice(0, 1)).toUpperCase();
}

/**
 * What a product looks like before it has a photograph.
 *
 * <p>Most new shops list products before they photograph them, so this is the storefront's most
 * common image. A flat grey box with "No image" in it read as broken; this is tinted from the
 * shop's own palette and carries the product's initials, so a grid of unphotographed products
 * still looks like a deliberate catalogue.
 */
export function ProductPlaceholder({
  name,
  label,
  category,
  size = 'md',
}: {
  name: string;
  label?: string | null;
  /** The shop category, used for the faint product-type mark behind the monogram. */
  category?: string | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const text = size === 'lg' ? 'text-4xl' : size === 'sm' ? 'text-sm' : 'text-2xl';
  const badge =
    size === 'lg' ? 'size-24' : size === 'sm' ? 'size-9' : 'size-16';
  return (
    <div
      role="img"
      aria-label={`${name} — no photo yet`}
      className="relative flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(circle at 28% 18%, hsl(var(--primary) / 0.20), transparent 54%), linear-gradient(135deg, hsl(var(--primary) / 0.11), hsl(var(--muted)))',
      }}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="absolute right-3 top-3 size-4 text-primary/35"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </svg>
      {category && size !== 'sm' ? (
        <CategoryGlyph
          label={category}
          className="absolute left-1/2 top-1/2 h-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2 text-primary opacity-[0.09]"
        />
      ) : null}
      {/* A plate rather than a faint letter in the corner: the square is the largest object in a
          product card, and most new shops fill it with this until they photograph the product. */}
      <span
        aria-hidden
        className={`grid ${badge} place-items-center rounded-full bg-background/70 ring-1 ring-primary/20 backdrop-blur-[1px]`}
      >
        <span className={`${text} font-semibold tracking-tight text-primary/80`}>
          {initials(name)}
        </span>
      </span>
      {label && size !== 'sm' ? (
        <span aria-hidden className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </span>
      ) : null}
    </div>
  );
}
